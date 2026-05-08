import { getRepositoryToken } from '@nestjs/typeorm';
import { Test } from '@nestjs/testing';
import { AmqpEventBusService } from '@windsurf/common/amqp/amqp-event-bus.service';
import type { DomainEvent } from '@windsurf/common/events/domain-event';
import { DOMAIN_EVENTS } from '@windsurf/common/messaging/patterns';
import {
  FakeEventBus,
  InMemoryRepository,
} from '../../testing/e2e/fakes';
import { NotificationLogEntity } from '../src/notification-log.entity';
import { NotificationSubscriber } from '../src/notification.subscriber';

describe('notification-service e2e', () => {
  it('queues customer notifications from commerce events', async () => {
    const eventBus = new FakeEventBus();
    const repository = new InMemoryRepository<NotificationLogEntity>('id');
    const moduleRef = await Test.createTestingModule({
      providers: [
        NotificationSubscriber,
        { provide: AmqpEventBusService, useValue: eventBus },
        { provide: getRepositoryToken(NotificationLogEntity), useValue: repository },
      ],
    }).compile();

    await moduleRef.init();
    await eventBus.emit(commerceOrderPlacedEvent());
    await moduleRef.close();

    const notifications = repository.all();
    expect(notifications).toHaveLength(1);
    expect(notifications[0].eventType).toBe(DOMAIN_EVENTS.COMMERCE_ORDER_PLACED);
    expect(notifications[0].recipient).toBe('ada@example.com');
    expect(notifications[0].channel).toBe('EMAIL');
    expect(notifications[0].status).toBe('QUEUED');
  });

  it('routes infrastructure events to operations when there is no customer email', async () => {
    const eventBus = new FakeEventBus();
    const repository = new InMemoryRepository<NotificationLogEntity>('id');
    const moduleRef = await Test.createTestingModule({
      providers: [
        NotificationSubscriber,
        { provide: AmqpEventBusService, useValue: eventBus },
        { provide: getRepositoryToken(NotificationLogEntity), useValue: repository },
      ],
    }).compile();

    await moduleRef.init();
    await eventBus.emit(inventoryAdjustedEvent());
    await moduleRef.close();

    expect(repository.all()[0].recipient).toBe('ops@windsurf.local');
    expect(repository.all()[0].channel).toBe('OPS');
  });
});

function commerceOrderPlacedEvent(): DomainEvent {
  return {
    eventId: 'event_order_placed',
    type: DOMAIN_EVENTS.COMMERCE_ORDER_PLACED,
    aggregateId: 'order_123',
    aggregateType: 'purchase_order',
    version: 1,
    occurredAt: new Date().toISOString(),
    payload: {
      orderId: 'order_123',
      customerEmail: 'ada@example.com',
    },
  };
}

function inventoryAdjustedEvent(): DomainEvent {
  return {
    eventId: 'event_inventory_adjusted',
    type: DOMAIN_EVENTS.INVENTORY_STOCK_ADJUSTED,
    aggregateId: 'BOARD-FREERIDE-145',
    aggregateType: 'inventory_stock',
    version: 1,
    occurredAt: new Date().toISOString(),
    payload: {
      productId: 'BOARD-FREERIDE-145',
    },
  };
}
