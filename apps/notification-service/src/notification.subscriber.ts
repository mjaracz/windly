import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { AmqpEventBusService } from '@windly/common/amqp/amqp-event-bus.service';
import { DomainEvent } from '@windly/common/events/domain-event';
import { NotificationLogRepository } from './notification-log.repository';

@Injectable()
export class NotificationSubscriber implements OnModuleInit {
  private readonly logger = new Logger(NotificationSubscriber.name);

  constructor(
    private readonly eventBus: AmqpEventBusService,
    private readonly notifications: NotificationLogRepository,
  ) {}

  async onModuleInit(): Promise<void> {
    await this.eventBus.subscribe(
      'notification.domain-events',
      ['commerce.#', 'payment.#', 'inventory.#'],
      (event) => this.handle(event),
    );
  }

  private async handle(event: DomainEvent): Promise<void> {
    const payload = event.payload as Record<string, unknown>;
    const recipient =
      typeof payload.customerEmail === 'string' ? payload.customerEmail : 'ops@windly.local';

    await this.notifications.save(
      this.notifications.create({
        eventId: event.eventId,
        eventType: event.type,
        channel: recipient.startsWith('ops@') ? 'OPS' : 'EMAIL',
        recipient,
        status: 'QUEUED',
        payload,
      }),
    );

    this.logger.log(`Queued notification for ${event.type} to ${recipient}`);
  }
}
