import { Injectable, OnModuleInit } from '@nestjs/common';
import { AmqpEventBusService } from '@windsurf/common/amqp/amqp-event-bus.service';
import { DomainEvent } from '@windsurf/common/events/domain-event';
import { DOMAIN_EVENTS } from '@windsurf/common/messaging/patterns';
import { CommerceService } from './commerce.service';

@Injectable()
export class CommerceEventSubscriber implements OnModuleInit {
  constructor(
    private readonly eventBus: AmqpEventBusService,
    private readonly commerce: CommerceService,
  ) {}

  async onModuleInit(): Promise<void> {
    await this.eventBus.subscribe(
      'commerce.payment-events',
      [DOMAIN_EVENTS.PAYMENT_AUTHORIZED, DOMAIN_EVENTS.PAYMENT_DECLINED],
      (event) => this.handle(event),
    );
  }

  private async handle(event: DomainEvent): Promise<void> {
    if (event.type === DOMAIN_EVENTS.PAYMENT_AUTHORIZED) {
      await this.commerce.markOrderPaid(event);
      return;
    }

    if (event.type === DOMAIN_EVENTS.PAYMENT_DECLINED) {
      await this.commerce.markOrderCancelled(event);
    }
  }
}
