import { Injectable, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { AmqpEventBusService } from '@windsurf/common/amqp/amqp-event-bus.service';
import { DomainEvent } from '@windsurf/common/events/domain-event';
import { DOMAIN_EVENTS } from '@windsurf/common/messaging/patterns';
import { Repository } from 'typeorm';
import { IntegrationDispatchEntity } from './integration-dispatch.entity';
import { OrderExportService } from './order-export.service';
import { SoapErpClient } from './soap-erp.client';

@Injectable()
export class IntegrationSubscriber implements OnModuleInit {
  constructor(
    private readonly eventBus: AmqpEventBusService,
    private readonly soapErp: SoapErpClient,
    private readonly exports: OrderExportService,
    @InjectRepository(IntegrationDispatchEntity)
    private readonly dispatches: Repository<IntegrationDispatchEntity>,
  ) {}

  async onModuleInit(): Promise<void> {
    await this.eventBus.subscribe(
      'integration.domain-events',
      [DOMAIN_EVENTS.COMMERCE_ORDER_PLACED, DOMAIN_EVENTS.COMMERCE_RENTAL_CREATED],
      (event) => this.handle(event),
    );
  }

  private async handle(event: DomainEvent): Promise<void> {
    const payload = event.payload as Record<string, unknown>;
    const soapResult = await this.soapErp.pushCommerceEvent(event);
    await this.dispatches.save(
      this.dispatches.create({
        eventId: event.eventId,
        eventType: event.type,
        target: 'SOAP_ERP',
        status: soapResult.sent ? 'SENT' : 'SKIPPED',
        externalReference: soapResult.reference,
        payload,
      }),
    );

    const exportResult = await this.exports.writeCommerceExport(event);
    await this.dispatches.save(
      this.dispatches.create({
        eventId: event.eventId,
        eventType: event.type,
        target: 'S3_EXPORT',
        status: exportResult.sent ? 'SENT' : 'SKIPPED',
        externalReference: exportResult.reference,
        payload,
      }),
    );
  }
}
