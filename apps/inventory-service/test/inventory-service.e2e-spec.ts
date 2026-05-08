import { getRepositoryToken } from '@nestjs/typeorm';
import { AmqpEventBusService } from '@windsurf/common/amqp/amqp-event-bus.service';
import { EventStoreService } from '@windsurf/common/events/event-store.service';
import type { DomainEvent } from '@windsurf/common/events/domain-event';
import { DOMAIN_EVENTS, INVENTORY_PATTERNS } from '@windsurf/common/messaging/patterns';
import type { RpcResult } from '@windsurf/common/messaging/rpc';
import { firstValueFrom } from 'rxjs';
import {
  createTestingModule,
  FakeEventBus,
  FakeEventStore,
  InMemoryRepository,
  type StartedMicroservice,
  startTcpMicroservice,
} from '../../testing/e2e/fakes';
import { InventoryController } from '../src/inventory.controller';
import { InventoryEventSubscriber } from '../src/inventory-event.subscriber';
import { InventoryStockEntity } from '../src/inventory-stock.entity';
import { InventoryService } from '../src/inventory.service';

describe('inventory-service e2e', () => {
  let started: StartedMicroservice | undefined;
  let eventBus: FakeEventBus;

  beforeEach(async () => {
    eventBus = new FakeEventBus();

    started = await startTcpMicroservice(
      createTestingModule({
        controllers: [InventoryController],
        providers: [
          InventoryService,
          InventoryEventSubscriber,
          { provide: getRepositoryToken(InventoryStockEntity), useValue: new InMemoryRepository('productId') },
          { provide: EventStoreService, useValue: new FakeEventStore() },
          { provide: AmqpEventBusService, useValue: eventBus },
        ],
      }),
    );
  });

  afterEach(async () => {
    await started?.close();
  });

  it('creates a stock projection from a catalog event', async () => {
    await eventBus.emit(catalogCreatedEvent('BOARD-FREERIDE-145'));

    const result = await firstValueFrom(
      started!.client.send<RpcResult<InventoryStockEntity>>(INVENTORY_PATTERNS.GET_STOCK, {
        payload: { productId: 'BOARD-FREERIDE-145' },
      }),
    );

    expect(result.ok).toBe(true);
    expect(result.data?.availableUnits).toBe(0);
    expect(result.data?.reservedUnits).toBe(0);
  });

  it('adjusts and reserves stock through worker message patterns', async () => {
    const adjusted = await firstValueFrom(
      started!.client.send<RpcResult<InventoryStockEntity>>(INVENTORY_PATTERNS.ADJUST_STOCK, {
        payload: { productId: 'BOARD-FREERIDE-145', availableUnits: 6 },
      }),
    );
    const reserved = await firstValueFrom(
      started!.client.send<RpcResult<InventoryStockEntity>>(INVENTORY_PATTERNS.RESERVE_STOCK, {
        payload: {
          productId: 'BOARD-FREERIDE-145',
          quantity: 2,
          reason: 'purchase',
          referenceId: 'order_123',
        },
      }),
    );

    expect(adjusted.ok).toBe(true);
    expect(reserved.ok).toBe(true);
    expect(reserved.data?.availableUnits).toBe(6);
    expect(reserved.data?.reservedUnits).toBe(2);
    expect(eventBus.published.map((event) => event.type)).toEqual([
      DOMAIN_EVENTS.INVENTORY_STOCK_ADJUSTED,
      DOMAIN_EVENTS.INVENTORY_STOCK_RESERVED,
    ]);
  });

  it('rejects reservations that exceed free stock', async () => {
    await firstValueFrom(
      started!.client.send(INVENTORY_PATTERNS.ADJUST_STOCK, {
        payload: { productId: 'BOARD-FREERIDE-145', availableUnits: 1 },
      }),
    );

    const result = await firstValueFrom(
      started!.client.send<RpcResult<InventoryStockEntity>>(INVENTORY_PATTERNS.RESERVE_STOCK, {
        payload: {
          productId: 'BOARD-FREERIDE-145',
          quantity: 2,
          reason: 'rental',
          referenceId: 'rental_123',
        },
      }),
    );

    expect(result.ok).toBe(false);
    expect(result.error?.code).toBe('INSUFFICIENT_STOCK');
  });

  it('rejects stock adjustments without a product ID without throwing', async () => {
    const result = await firstValueFrom(
      started!.client.send<RpcResult<InventoryStockEntity>>(INVENTORY_PATTERNS.ADJUST_STOCK, {
        payload: { availableUnits: 6 },
      }),
    );

    expect(result.ok).toBe(false);
    expect(result.error?.code).toBe('INVALID_PRODUCT_ID');
  });
});

function catalogCreatedEvent(productId: string): DomainEvent {
  return {
    eventId: 'event_catalog_created',
    type: DOMAIN_EVENTS.CATALOG_ITEM_CREATED,
    aggregateId: productId,
    aggregateType: 'catalog_item',
    version: 1,
    occurredAt: new Date().toISOString(),
    payload: { productId },
  };
}
