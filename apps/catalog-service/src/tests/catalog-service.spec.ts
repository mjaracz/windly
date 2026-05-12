import { getRepositoryToken } from '@nestjs/typeorm';
import { Test } from '@nestjs/testing';
import { AmqpEventBusService } from '@windly/common/amqp/amqp-event-bus.service';
import { EventStoreService } from '@windly/common/events/event-store.service';
import { DOMAIN_EVENTS } from '@windly/common/messaging/patterns';
import { ok } from '@windly/common/messaging/rpc';
import { EventBusMock } from '../../../testing/src/tests/event-bus.mock';
import { EventStoreMock } from '../../../testing/src/tests/event-store.mock';
import { CatalogController } from '../catalog.controller';
import { CatalogItemEntity } from '../catalog-item.entity';
import { CatalogService, type CreateCatalogItemCommand } from '../catalog.service';
import {
  catalogItem,
  CatalogItemRepositoryMock,
  CatalogServiceMock,
} from './catalog.mock';

const createCommand: CreateCatalogItemCommand = {
  productId: 'ITEM-001',
  name: 'Trail Bike',
  category: 'cycling',
  purchasePriceCents: 120_000,
  rentalPricePerDayCents: 2_500,
  currency: 'pln',
  rentable: true,
  purchasable: true,
};

describe('CatalogService', () => {
  let service: CatalogService;
  let repository: CatalogItemRepositoryMock;
  let events: EventStoreMock;
  let eventBus: EventBusMock;

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      providers: [
        CatalogService,
        {
          provide: getRepositoryToken(CatalogItemEntity),
          useClass: CatalogItemRepositoryMock,
        },
        { provide: EventStoreService, useClass: EventStoreMock },
        { provide: AmqpEventBusService, useClass: EventBusMock },
      ],
    }).compile();

    service = moduleRef.get(CatalogService);
    repository = moduleRef.get<CatalogItemRepositoryMock>(getRepositoryToken(CatalogItemEntity));
    events = moduleRef.get<EventStoreMock>(EventStoreService);
    eventBus = moduleRef.get<EventBusMock>(AmqpEventBusService);
  });

  it('creates a catalog item and publishes a domain event', async () => {
    const result = await service.create(createCommand);

    expect(result.ok).toBe(true);
    expect(result.data).toMatchObject({
      productId: 'ITEM-001',
      description: '',
      currency: 'PLN',
    });
    expect(repository.all()).toHaveLength(1);
    expect(events.appended).toMatchObject([
      {
        type: DOMAIN_EVENTS.CATALOG_ITEM_CREATED,
        aggregateId: 'ITEM-001',
        aggregateType: 'catalog_item',
      },
    ]);
    expect(eventBus.published).toEqual(events.appended);
  });

  it('rejects duplicate product identifiers without publishing another event', async () => {
    repository.seed(catalogItem({ productId: 'ITEM-001' }));

    const result = await service.create(createCommand);

    expect(result).toMatchObject({
      ok: false,
      error: { code: 'DUPLICATE_PRODUCT_ID' },
    });
    expect(events.appended).toHaveLength(0);
    expect(eventBus.published).toHaveLength(0);
  });

  it('returns and lists catalog items as RPC results', async () => {
    repository.seed(
      catalogItem({ productId: 'ITEM-B', name: 'Zen Tent', category: 'camping' }),
      catalogItem({ productId: 'ITEM-A', name: 'Alpine Bike', category: 'cycling' }),
    );

    await expect(service.get('ITEM-A')).resolves.toMatchObject({
      ok: true,
      data: { productId: 'ITEM-A' },
    });
    await expect(service.list()).resolves.toMatchObject({
      ok: true,
      data: [
        { productId: 'ITEM-B', category: 'camping' },
        { productId: 'ITEM-A', category: 'cycling' },
      ],
    });
  });

  it('reports missing catalog items as not found', async () => {
    await expect(service.get('UNKNOWN')).resolves.toMatchObject({
      ok: false,
      error: { code: 'NOT_FOUND' },
    });
  });
});

describe('CatalogController', () => {
  let controller: CatalogController;
  let catalog: CatalogServiceMock;

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [CatalogController],
      providers: [{ provide: CatalogService, useClass: CatalogServiceMock }],
    }).compile();

    controller = moduleRef.get(CatalogController);
    catalog = moduleRef.get<CatalogServiceMock>(CatalogService);
  });

  it('passes create envelopes to the catalog service', async () => {
    const response = ok(catalogItem());
    catalog.create.mockResolvedValue(response);

    await expect(controller.create({ payload: createCommand })).resolves.toBe(response);
    expect(catalog.create).toHaveBeenCalledWith(createCommand);
  });

  it('passes get envelopes to the catalog service', async () => {
    const response = ok(catalogItem({ productId: 'ITEM-GET' }));
    catalog.get.mockResolvedValue(response);

    await expect(controller.get({ payload: { productId: 'ITEM-GET' } })).resolves.toBe(response);
    expect(catalog.get).toHaveBeenCalledWith('ITEM-GET');
  });

  it('returns the catalog list through the service boundary', async () => {
    const response = ok([catalogItem()]);
    catalog.list.mockResolvedValue(response);

    await expect(controller.list()).resolves.toBe(response);
    expect(catalog.list).toHaveBeenCalledWith();
  });
});
