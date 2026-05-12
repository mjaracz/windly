import { Logger } from '@nestjs/common';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Test } from '@nestjs/testing';
import { AmqpEventBusService } from '@windly/common/amqp/amqp-event-bus.service';
import type { DomainEvent } from '@windly/common/events/domain-event';
import { DOMAIN_EVENTS } from '@windly/common/messaging/patterns';
import { EventBusMock } from '../../../testing/src/tests/event-bus.mock';
import { NotificationLogEntity } from '../notification-log.entity';
import { NotificationSubscriber } from '../notification.subscriber';
import { NotificationLogRepositoryMock } from './notification.mock';

describe('NotificationSubscriber', () => {
  let subscriber: NotificationSubscriber;
  let eventBus: EventBusMock;
  let notifications: NotificationLogRepositoryMock;

  beforeEach(async () => {
    jest.spyOn(Logger.prototype, 'log').mockImplementation();

    const moduleRef = await Test.createTestingModule({
      providers: [
        NotificationSubscriber,
        { provide: AmqpEventBusService, useClass: EventBusMock },
        {
          provide: getRepositoryToken(NotificationLogEntity),
          useClass: NotificationLogRepositoryMock,
        },
      ],
    }).compile();

    subscriber = moduleRef.get(NotificationSubscriber);
    eventBus = moduleRef.get<EventBusMock>(AmqpEventBusService);
    notifications = moduleRef.get<NotificationLogRepositoryMock>(
      getRepositoryToken(NotificationLogEntity),
    );
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('queues customer notifications for commerce events', async () => {
    await subscriber.onModuleInit();
    await eventBus.emit(
      domainEvent(DOMAIN_EVENTS.COMMERCE_ORDER_PLACED, {
        orderId: 'order-1',
        customerEmail: 'customer@example.com',
      }),
    );

    expect(notifications.all()).toMatchObject([
      {
        eventId: 'event-1',
        eventType: DOMAIN_EVENTS.COMMERCE_ORDER_PLACED,
        channel: 'EMAIL',
        recipient: 'customer@example.com',
        status: 'QUEUED',
        payload: { orderId: 'order-1', customerEmail: 'customer@example.com' },
      },
    ]);
  });

  it('routes infrastructure notifications to operations when customer email is absent', async () => {
    await subscriber.onModuleInit();
    await eventBus.emit(domainEvent(DOMAIN_EVENTS.INVENTORY_STOCK_ADJUSTED, { productId: 'ITEM' }));
    await eventBus.emit(domainEvent(DOMAIN_EVENTS.CATALOG_ITEM_CREATED, { productId: 'ITEM' }));

    expect(notifications.all()).toMatchObject([
      {
        eventType: DOMAIN_EVENTS.INVENTORY_STOCK_ADJUSTED,
        channel: 'OPS',
        recipient: 'ops@windly.local',
        status: 'QUEUED',
      },
    ]);
  });
});

function domainEvent(type: string, payload: Record<string, unknown>): DomainEvent {
  return {
    eventId: 'event-1',
    type,
    aggregateId: String(payload.orderId ?? payload.productId ?? 'aggregate-1'),
    aggregateType: 'test',
    version: 1,
    occurredAt: '2026-01-01T00:00:00.000Z',
    payload,
  };
}
