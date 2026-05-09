import { AmqpEventBusService } from '@windly/common/amqp/amqp-event-bus.service';
import { EventStoreService } from '@windly/common/events/event-store.service';
import { CATALOG_PATTERNS, DOMAIN_EVENTS } from '@windly/common/messaging/patterns';
import type { RpcResult } from '@windly/common/messaging/rpc';
import { firstValueFrom } from 'rxjs';
import {
  createTestingModule,
  FakeEventBus,
  FakeEventStore,
  InMemoryRepository,
  type StartedMicroservice,
  startTcpMicroservice,
} from '../../testing/e2e/fakes';
import { CatalogController } from '../src/catalog.controller';
import type { CatalogItemEntity } from '../src/catalog-item.entity';
import { CatalogItemsRepository } from '../src/catalog-items.repository';
import { CatalogService, type CreateCatalogItemCommand } from '../src/catalog.service';

describe('catalog-service e2e', () => {
  let started: StartedMicroservice | undefined;
  let repository: InMemoryRepository<CatalogItemEntity>;
  let eventBus: FakeEventBus;

  beforeEach(async () => {
    repository = new InMemoryRepository<CatalogItemEntity>('productId');
    eventBus = new FakeEventBus();

    started = await startTcpMicroservice(
      createTestingModule({
        controllers: [CatalogController],
        providers: [
          CatalogService,
          { provide: CatalogItemsRepository, useValue: repository },
          { provide: EventStoreService, useValue: new FakeEventStore() },
          { provide: AmqpEventBusService, useValue: eventBus },
        ],
      }),
    );
  });

  afterEach(async () => {
    await started?.close();
  });

  it('creates a catalog item, stores a projection, and publishes an event', async () => {
    const result = await firstValueFrom(
      started!.client.send<RpcResult<CatalogItemEntity>>(CATALOG_PATTERNS.CREATE_ITEM, {
        payload: catalogItem(),
      }),
    );

    expect(result.ok).toBe(true);
    expect(result.data?.productId).toBe('ITEM-TRAIL-001');
    expect(result.data?.currency).toBe('PLN');
    expect(repository.all()).toHaveLength(1);
    expect(eventBus.published).toHaveLength(1);
    expect(eventBus.published[0].type).toBe(DOMAIN_EVENTS.CATALOG_ITEM_CREATED);
  });

  it('returns a duplicate product ID error through the worker boundary', async () => {
    await firstValueFrom(
      started!.client.send(CATALOG_PATTERNS.CREATE_ITEM, {
        payload: catalogItem(),
      }),
    );

    const result = await firstValueFrom(
      started!.client.send<RpcResult<CatalogItemEntity>>(CATALOG_PATTERNS.CREATE_ITEM, {
        payload: catalogItem(),
      }),
    );

    expect(result.ok).toBe(false);
    expect(result.error?.code).toBe('DUPLICATE_PRODUCT_ID');
  });

  it('lists and reads catalog items by product ID', async () => {
    await firstValueFrom(
      started!.client.send(CATALOG_PATTERNS.CREATE_ITEM, {
        payload: catalogItem(),
      }),
    );

    const list = await firstValueFrom(
      started!.client.send<RpcResult<CatalogItemEntity[]>>(CATALOG_PATTERNS.LIST_ITEMS, {}),
    );
    const item = await firstValueFrom(
      started!.client.send<RpcResult<CatalogItemEntity>>(CATALOG_PATTERNS.GET_ITEM, {
        payload: { productId: 'ITEM-TRAIL-001' },
      }),
    );

    expect(list.ok).toBe(true);
    expect(list.data).toHaveLength(1);
    expect(item.ok).toBe(true);
    expect(item.data?.name).toBe('Trail camera kit');
  });
});

function catalogItem(): CreateCatalogItemCommand {
  return {
    productId: 'ITEM-TRAIL-001',
    name: 'Trail camera kit',
    description: 'Portable equipment kit for field teams and rental customers.',
    category: 'equipment',
    purchasePriceCents: 489_900,
    rentalPricePerDayCents: 17_900,
    currency: 'pln',
    rentable: true,
    purchasable: true,
  };
}
