import type { PutObjectCommand } from '@aws-sdk/client-s3';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Test } from '@nestjs/testing';
import { AmqpEventBusService } from '@windly/common/amqp/amqp-event-bus.service';
import type { DomainEvent } from '@windly/common/events/domain-event';
import { DOMAIN_EVENTS } from '@windly/common/messaging/patterns';
import { EventBusMock } from '../../../testing/src/tests/event-bus.mock';
import { IntegrationDispatchEntity } from '../integration-dispatch.entity';
import { IntegrationSubscriber } from '../integration.subscriber';
import { S3_EXPORT_CLIENT, SOAP_CLIENT_FACTORY } from '../integration-tokens';
import { OrderExportService } from '../order-export.service';
import { SoapErpClient } from '../soap-erp.client';
import {
  IntegrationDispatchRepositoryMock,
  OrderExportServiceMock,
  S3ExportClientMock,
  SoapClientFactoryMock,
  SoapErpClientMock,
} from './integration.mock';

describe('IntegrationSubscriber', () => {
  let subscriber: IntegrationSubscriber;
  let eventBus: EventBusMock;
  let dispatches: IntegrationDispatchRepositoryMock;
  let soapErp: SoapErpClientMock;
  let exports: OrderExportServiceMock;

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      providers: [
        IntegrationSubscriber,
        { provide: AmqpEventBusService, useClass: EventBusMock },
        { provide: SoapErpClient, useClass: SoapErpClientMock },
        { provide: OrderExportService, useClass: OrderExportServiceMock },
        {
          provide: getRepositoryToken(IntegrationDispatchEntity),
          useClass: IntegrationDispatchRepositoryMock,
        },
      ],
    }).compile();

    subscriber = moduleRef.get(IntegrationSubscriber);
    eventBus = moduleRef.get<EventBusMock>(AmqpEventBusService);
    dispatches = moduleRef.get<IntegrationDispatchRepositoryMock>(
      getRepositoryToken(IntegrationDispatchEntity),
    );
    soapErp = moduleRef.get<SoapErpClientMock>(SoapErpClient);
    exports = moduleRef.get<OrderExportServiceMock>(OrderExportService);
  });

  it('dispatches commerce events to ERP and export targets', async () => {
    soapErp.pushCommerceEvent.mockResolvedValue({ sent: true, reference: 'erp-123' });
    exports.writeCommerceExport.mockResolvedValue({
      sent: false,
      reference: 'AWS_EXPORT_BUCKET not configured',
    });

    await subscriber.onModuleInit();
    await eventBus.emit(commerceEvent(DOMAIN_EVENTS.COMMERCE_ORDER_PLACED));
    await eventBus.emit(commerceEvent(DOMAIN_EVENTS.PAYMENT_AUTHORIZED));

    expect(soapErp.pushCommerceEvent).toHaveBeenCalledTimes(1);
    expect(exports.writeCommerceExport).toHaveBeenCalledTimes(1);
    expect(dispatches.all()).toMatchObject([
      {
        eventId: 'commerce-event-1',
        eventType: DOMAIN_EVENTS.COMMERCE_ORDER_PLACED,
        target: 'SOAP_ERP',
        status: 'SENT',
        externalReference: 'erp-123',
        payload: { orderId: 'order-1' },
      },
      {
        eventId: 'commerce-event-1',
        eventType: DOMAIN_EVENTS.COMMERCE_ORDER_PLACED,
        target: 'S3_EXPORT',
        status: 'SKIPPED',
        externalReference: 'AWS_EXPORT_BUCKET not configured',
        payload: { orderId: 'order-1' },
      },
    ]);
  });
});

describe('OrderExportService', () => {
  const originalBucket = process.env.AWS_EXPORT_BUCKET;
  let s3: S3ExportClientMock;

  afterEach(() => {
    restoreEnv('AWS_EXPORT_BUCKET', originalBucket);
  });

  it('skips S3 export when the bucket is not configured', async () => {
    delete process.env.AWS_EXPORT_BUCKET;
    const moduleRef = await Test.createTestingModule({
      providers: [
        OrderExportService,
        { provide: S3_EXPORT_CLIENT, useClass: S3ExportClientMock },
      ],
    }).compile();
    const service = moduleRef.get(OrderExportService);
    s3 = moduleRef.get<S3ExportClientMock>(S3_EXPORT_CLIENT);

    await expect(service.writeCommerceExport(commerceEvent())).resolves.toEqual({
      sent: false,
      reference: 'AWS_EXPORT_BUCKET not configured',
    });
    expect(s3.send).not.toHaveBeenCalled();
  });

  it('writes commerce events to the configured S3 bucket', async () => {
    process.env.AWS_EXPORT_BUCKET = 'windly-exports';
    const moduleRef = await Test.createTestingModule({
      providers: [
        OrderExportService,
        { provide: S3_EXPORT_CLIENT, useClass: S3ExportClientMock },
      ],
    }).compile();
    const service = moduleRef.get(OrderExportService);
    s3 = moduleRef.get<S3ExportClientMock>(S3_EXPORT_CLIENT);

    const result = await service.writeCommerceExport(commerceEvent());
    const command = s3.send.mock.calls[0]?.[0] as PutObjectCommand;

    expect(result).toEqual({
      sent: true,
      reference: `s3://windly-exports/commerce-events/${DOMAIN_EVENTS.COMMERCE_ORDER_PLACED}/commerce-event-1.json`,
    });
    expect(command.input).toMatchObject({
      Bucket: 'windly-exports',
      Key: `commerce-events/${DOMAIN_EVENTS.COMMERCE_ORDER_PLACED}/commerce-event-1.json`,
      ContentType: 'application/json',
    });
    expect(JSON.parse(command.input.Body as string)).toMatchObject({
      eventId: 'commerce-event-1',
      type: DOMAIN_EVENTS.COMMERCE_ORDER_PLACED,
    });
  });
});

describe('SoapErpClient', () => {
  const originalWsdl = process.env.SOAP_ERP_WSDL_URL;
  let factory: SoapClientFactoryMock;

  afterEach(() => {
    restoreEnv('SOAP_ERP_WSDL_URL', originalWsdl);
  });

  it('skips SOAP pushes when the WSDL URL is not configured', async () => {
    delete process.env.SOAP_ERP_WSDL_URL;
    const moduleRef = await Test.createTestingModule({
      providers: [
        SoapErpClient,
        { provide: SOAP_CLIENT_FACTORY, useClass: SoapClientFactoryMock },
      ],
    }).compile();
    const client = moduleRef.get(SoapErpClient);
    factory = moduleRef.get<SoapClientFactoryMock>(SOAP_CLIENT_FACTORY);

    await expect(client.pushCommerceEvent(commerceEvent())).resolves.toEqual({
      sent: false,
      reference: 'SOAP_ERP_WSDL_URL not configured',
    });
    expect(factory.createClient).not.toHaveBeenCalled();
  });

  it('pushes commerce events through the configured SOAP client', async () => {
    process.env.SOAP_ERP_WSDL_URL = 'https://erp.example.test/wsdl';
    const moduleRef = await Test.createTestingModule({
      providers: [
        SoapErpClient,
        { provide: SOAP_CLIENT_FACTORY, useClass: SoapClientFactoryMock },
      ],
    }).compile();
    const client = moduleRef.get(SoapErpClient);
    factory = moduleRef.get<SoapClientFactoryMock>(SOAP_CLIENT_FACTORY);

    await expect(client.pushCommerceEvent(commerceEvent())).resolves.toEqual({
      sent: true,
      reference: '{"accepted":true}',
    });
    expect(factory.createClient).toHaveBeenCalledWith('https://erp.example.test/wsdl');
    expect(factory.submitCommerceEvent).toHaveBeenCalledWith(
      expect.objectContaining({
        eventId: 'commerce-event-1',
        eventType: DOMAIN_EVENTS.COMMERCE_ORDER_PLACED,
        aggregateId: 'order-1',
        payloadJson: JSON.stringify({ orderId: 'order-1' }),
      }),
    );
  });
});

function commerceEvent(type: string = DOMAIN_EVENTS.COMMERCE_ORDER_PLACED): DomainEvent {
  return {
    eventId: 'commerce-event-1',
    type,
    aggregateId: 'order-1',
    aggregateType: 'purchase_order',
    version: 1,
    occurredAt: '2026-01-01T00:00:00.000Z',
    payload: { orderId: 'order-1' },
  };
}

function restoreEnv(key: 'AWS_EXPORT_BUCKET' | 'SOAP_ERP_WSDL_URL', value: string | undefined): void {
  if (value === undefined) {
    delete process.env[key];
    return;
  }

  process.env[key] = value;
}
