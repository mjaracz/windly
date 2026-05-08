import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { AmqpEventBusService } from '@windsurf/common/amqp/amqp-event-bus.service';
import { DomainEvent } from '@windsurf/common/events/domain-event';
import { Repository } from 'typeorm';
import { NotificationLogEntity } from './notification-log.entity';

@Injectable()
export class NotificationSubscriber implements OnModuleInit {
  private readonly logger = new Logger(NotificationSubscriber.name);

  constructor(
    private readonly eventBus: AmqpEventBusService,
    @InjectRepository(NotificationLogEntity)
    private readonly notifications: Repository<NotificationLogEntity>,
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
      typeof payload.customerEmail === 'string' ? payload.customerEmail : 'ops@windsurf.local';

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
