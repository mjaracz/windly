import { Injectable, OnModuleInit } from '@nestjs/common';
import { AmqpEventBusService } from '@windsurf/common/amqp/amqp-event-bus.service';
import { DomainEvent } from '@windsurf/common/events/domain-event';
import { DOMAIN_EVENTS } from '@windsurf/common/messaging/patterns';
import { InventoryService } from './inventory.service';

@Injectable()
export class InventoryEventSubscriber implements OnModuleInit {
  constructor(
    private readonly eventBus: AmqpEventBusService,
    private readonly inventory: InventoryService,
  ) {}

  async onModuleInit(): Promise<void> {
    await this.eventBus.subscribe(
      'inventory.domain-events',
      [DOMAIN_EVENTS.CATALOG_ITEM_CREATED],
      (event) => this.handle(event),
    );
  }

  private async handle(event: DomainEvent): Promise<void> {
    if (event.type === DOMAIN_EVENTS.CATALOG_ITEM_CREATED) {
      await this.inventory.ensureProductId(event.aggregateId);
    }
  }
}
