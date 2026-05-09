import { Test } from '@nestjs/testing';
import { AmqpEventBusService } from '@windly/common/amqp/amqp-event-bus.service';
import type { DomainEvent } from '@windly/common/events/domain-event';
import { DOMAIN_EVENTS } from '@windly/common/messaging/patterns';
import { FakeEventBus, InMemoryRepository } from '../../testing/e2e/fakes';
import type { IntegrationDispatchEntity } from '../src/integration-dispatch.entity';
import { IntegrationDispatchRepository } from '../src/integration-dispatch.repository';
import { IntegrationSubscriber } from '../src/integration.subscriber';
import { OrderExportService } from '../src/order-export.service';
import { SoapErpClient } from '../src/soap-erp.client';

describe('integration-service e2e', () => {
  it('dispatches commerce order events to SOAP ERP and S3 export adapters', async () => {
    const eventBus = new FakeEventBus();
    const repository = new InMemoryRepository<IntegrationDispatchEntity>('id');
    const moduleRef = await Test.createTestingModule({
      providers: [
        IntegrationSubscriber,
        { provide: AmqpEventBusService, useValue: eventBus },
        { provide: IntegrationDispatchRepository, useValue: repository },
        {
          provide: SoapErpClient,
          useValue: {
            pushCommerceEvent: jest.fn().mockResolvedValue({
              sent: true,
              reference: 'soap:submit-123',
            }),
          },
        },
        {
          provide: OrderExportService,
          useValue: {
            writeCommerceExport: jest.fn().mockResolvedValue({
              sent: true,
              reference: 's3://portfolio/events/order.json',
            }),
          },
        },
      ],
    }).compile();

    await moduleRef.init();
    await eventBus.emit(commerceOrderPlacedEvent());
    await moduleRef.close();

    const dispatches = repository.all();
    expect(dispatches).toHaveLength(2);
    expect(dispatches.map((dispatch) => dispatch.target)).toEqual(['SOAP_ERP', 'S3_EXPORT']);
    expect(dispatches.every((dispatch) => dispatch.status === 'SENT')).toBe(true);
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
