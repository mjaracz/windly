import { getRepositoryToken } from '@nestjs/typeorm';
import { Test } from '@nestjs/testing';
import { AmqpEventBusService } from '@windly/common/amqp/amqp-event-bus.service';
import type { DomainEvent } from '@windly/common/events/domain-event';
import { EventStoreService } from '@windly/common/events/event-store.service';
import { DOMAIN_EVENTS } from '@windly/common/messaging/patterns';
import { ok } from '@windly/common/messaging/rpc';
import { EventBusMock } from '../../../testing/src/tests/event-bus.mock';
import { EventStoreMock } from '../../../testing/src/tests/event-store.mock';
import { InventoryController } from '../inventory.controller';
import { InventoryEventSubscriber } from '../inventory-event.subscriber';
import { InventoryStockEntity } from '../inventory-stock.entity';
import { InventoryService } from '../inventory.service';
import {
  inventoryStock,
  InventoryServiceMock,
  InventoryStockRepositoryMock,
} from './inventory.mock';

describe('InventoryService', () => {
  let service: InventoryService;
  let repository: InventoryStockRepositoryMock;
  let events: EventStoreMock;
  let eventBus: EventBusMock;

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      providers: [
        InventoryService,
        {
          provide: getRepositoryToken(InventoryStockEntity),
          useClass: InventoryStockRepositoryMock,
        },
        { provide: EventStoreService, useClass: EventStoreMock },
        { provide: AmqpEventBusService, useClass: EventBusMock },
      ],
    }).compile();

    service = moduleRef.get(InventoryService);
    repository = moduleRef.get<InventoryStockRepositoryMock>(
      getRepositoryToken(InventoryStockEntity),
    );
    events = moduleRef.get<EventStoreMock>(EventStoreService);
    eventBus = moduleRef.get<EventBusMock>(AmqpEventBusService);
  });

  it('creates a zero stock projection when a new product appears', async () => {
    await service.ensureProductId('ITEM-NEW');
    await service.ensureProductId('');
    await service.ensureProductId('ITEM-NEW');

    expect(repository.all()).toMatchObject([
      { productId: 'ITEM-NEW', availableUnits: 0, reservedUnits: 0 },
    ]);
  });

  it('adjusts stock and publishes the inventory adjustment event', async () => {
    const result = await service.adjustStock({ productId: 'ITEM-001', availableUnits: 7 });

    expect(result).toMatchObject({
      ok: true,
      data: { productId: 'ITEM-001', availableUnits: 7, reservedUnits: 0 },
    });
    expect(repository.all()).toMatchObject([{ productId: 'ITEM-001', availableUnits: 7 }]);
    expect(events.appended).toMatchObject([
      {
        type: DOMAIN_EVENTS.INVENTORY_STOCK_ADJUSTED,
        aggregateId: 'ITEM-001',
      },
    ]);
    expect(eventBus.published).toEqual(events.appended);
  });

  it('rejects stock adjustments without a product id', async () => {
    const result = await service.adjustStock({ productId: '', availableUnits: 5 });

    expect(result).toMatchObject({
      ok: false,
      error: { code: 'INVALID_PRODUCT_ID' },
    });
    expect(events.appended).toHaveLength(0);
    expect(eventBus.published).toHaveLength(0);
  });

  it('returns stock projections and not-found failures', async () => {
    repository.seed(inventoryStock({ productId: 'ITEM-001', availableUnits: 3 }));

    await expect(service.getStock('ITEM-001')).resolves.toMatchObject({
      ok: true,
      data: { productId: 'ITEM-001', availableUnits: 3 },
    });
    await expect(service.getStock('MISSING')).resolves.toMatchObject({
      ok: false,
      error: { code: 'NOT_FOUND' },
    });
    await expect(service.getStock('')).resolves.toMatchObject({
      ok: false,
      error: { code: 'INVALID_PRODUCT_ID' },
    });
  });

  it('reserves available stock and publishes a reservation event', async () => {
    repository.seed(inventoryStock({ productId: 'ITEM-001', availableUnits: 6, reservedUnits: 1 }));

    const result = await service.reserve({
      productId: 'ITEM-001',
      quantity: 3,
      reason: 'purchase',
      referenceId: 'order-1',
    });

    expect(result).toMatchObject({
      ok: true,
      data: { productId: 'ITEM-001', reservedUnits: 4 },
    });
    expect(events.appended).toMatchObject([
      {
        type: DOMAIN_EVENTS.INVENTORY_STOCK_RESERVED,
        aggregateId: 'ITEM-001',
      },
    ]);
    expect(eventBus.published).toEqual(events.appended);
  });

  it('does not reserve missing or unavailable stock', async () => {
    repository.seed(inventoryStock({ productId: 'ITEM-001', availableUnits: 2, reservedUnits: 1 }));

    await expect(
      service.reserve({
        productId: 'MISSING',
        quantity: 1,
        reason: 'purchase',
        referenceId: 'order-1',
      }),
    ).resolves.toMatchObject({ ok: false, error: { code: 'NOT_FOUND' } });
    await expect(
      service.reserve({
        productId: 'ITEM-001',
        quantity: 2,
        reason: 'purchase',
        referenceId: 'order-2',
      }),
    ).resolves.toMatchObject({ ok: false, error: { code: 'INSUFFICIENT_STOCK' } });
    await expect(
      service.reserve({
        productId: '',
        quantity: 1,
        reason: 'purchase',
        referenceId: 'order-3',
      }),
    ).resolves.toMatchObject({ ok: false, error: { code: 'INVALID_PRODUCT_ID' } });
    expect(events.appended).toHaveLength(0);
  });
});

describe('InventoryController', () => {
  let controller: InventoryController;
  let inventory: InventoryServiceMock;

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [InventoryController],
      providers: [{ provide: InventoryService, useClass: InventoryServiceMock }],
    }).compile();

    controller = moduleRef.get(InventoryController);
    inventory = moduleRef.get<InventoryServiceMock>(InventoryService);
  });

  it('passes stock adjustment envelopes to the inventory service', async () => {
    const response = ok(inventoryStock());
    inventory.adjustStock.mockResolvedValue(response);

    await expect(
      controller.adjust({ payload: { productId: 'ITEM-001', availableUnits: 9 } }),
    ).resolves.toBe(response);
    expect(inventory.adjustStock).toHaveBeenCalledWith({
      productId: 'ITEM-001',
      availableUnits: 9,
    });
  });

  it('passes stock lookup envelopes to the inventory service', async () => {
    const response = ok(inventoryStock({ productId: 'ITEM-LOOKUP' }));
    inventory.getStock.mockResolvedValue(response);

    await expect(controller.get({ payload: { productId: 'ITEM-LOOKUP' } })).resolves.toBe(
      response,
    );
    expect(inventory.getStock).toHaveBeenCalledWith('ITEM-LOOKUP');
  });

  it('passes stock reservation envelopes to the inventory service', async () => {
    const response = ok(inventoryStock());
    const command = {
      productId: 'ITEM-001',
      quantity: 2,
      reason: 'rental' as const,
      referenceId: 'rental-1',
    };
    inventory.reserve.mockResolvedValue(response);

    await expect(controller.reserve({ payload: command })).resolves.toBe(response);
    expect(inventory.reserve).toHaveBeenCalledWith(command);
  });
});

describe('InventoryEventSubscriber', () => {
  let subscriber: InventoryEventSubscriber;
  let eventBus: EventBusMock;
  let inventory: InventoryServiceMock;

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      providers: [
        InventoryEventSubscriber,
        { provide: AmqpEventBusService, useClass: EventBusMock },
        { provide: InventoryService, useClass: InventoryServiceMock },
      ],
    }).compile();

    subscriber = moduleRef.get(InventoryEventSubscriber);
    eventBus = moduleRef.get<EventBusMock>(AmqpEventBusService);
    inventory = moduleRef.get<InventoryServiceMock>(InventoryService);
  });

  it('initializes stock projections from catalog item events', async () => {
    await subscriber.onModuleInit();
    await eventBus.emit(domainEvent(DOMAIN_EVENTS.CATALOG_ITEM_CREATED, 'ITEM-001'));
    await eventBus.emit(domainEvent(DOMAIN_EVENTS.PAYMENT_AUTHORIZED, 'payment-1'));

    expect(inventory.ensureProductId).toHaveBeenCalledTimes(1);
    expect(inventory.ensureProductId).toHaveBeenCalledWith('ITEM-001');
  });
});

function domainEvent(type: string, aggregateId: string): DomainEvent {
  return {
    eventId: `${type}-event`,
    type,
    aggregateId,
    aggregateType: 'test',
    version: 1,
    occurredAt: '2026-01-01T00:00:00.000Z',
    payload: {},
  };
}
