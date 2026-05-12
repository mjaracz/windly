import { getRepositoryToken } from '@nestjs/typeorm';
import { Test } from '@nestjs/testing';
import { AmqpEventBusService } from '@windly/common/amqp/amqp-event-bus.service';
import { EventStoreService } from '@windly/common/events/event-store.service';
import { DOMAIN_EVENTS } from '@windly/common/messaging/patterns';
import { ok } from '@windly/common/messaging/rpc';
import { EventBusMock } from '../../../testing/src/tests/event-bus.mock';
import { EventStoreMock } from '../../../testing/src/tests/event-store.mock';
import { PaymentController } from '../payment.controller';
import { PaymentRecordEntity } from '../payment-record.entity';
import { PaymentService, type AuthorizePaymentCommand } from '../payment.service';
import {
  paymentRecord,
  PaymentRecordRepositoryMock,
  PaymentServiceMock,
} from './payment.mock';

const authorizeCommand: AuthorizePaymentCommand = {
  orderId: 'order-1',
  amountCents: 1_500,
  currency: 'pln',
  paymentToken: 'tok_visa',
};

describe('PaymentService', () => {
  let service: PaymentService;
  let repository: PaymentRecordRepositoryMock;
  let events: EventStoreMock;
  let eventBus: EventBusMock;

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      providers: [
        PaymentService,
        {
          provide: getRepositoryToken(PaymentRecordEntity),
          useClass: PaymentRecordRepositoryMock,
        },
        { provide: EventStoreService, useClass: EventStoreMock },
        { provide: AmqpEventBusService, useClass: EventBusMock },
      ],
    }).compile();

    service = moduleRef.get(PaymentService);
    repository = moduleRef.get<PaymentRecordRepositoryMock>(
      getRepositoryToken(PaymentRecordEntity),
    );
    events = moduleRef.get<EventStoreMock>(EventStoreService);
    eventBus = moduleRef.get<EventBusMock>(AmqpEventBusService);
  });

  it('authorizes accepted payments and publishes a payment event', async () => {
    const result = await service.authorize(authorizeCommand);

    expect(result.ok).toBe(true);
    expect(result.data).toMatchObject({
      orderId: 'order-1',
      amountCents: 1_500,
      currency: 'PLN',
      status: 'AUTHORIZED',
    });
    expect(result.data?.paymentId).toMatch(/^payment_/);
    expect(repository.all()).toHaveLength(1);
    expect(events.appended).toMatchObject([
      {
        type: DOMAIN_EVENTS.PAYMENT_AUTHORIZED,
        aggregateType: 'payment',
      },
    ]);
    expect(eventBus.published).toEqual(events.appended);
  });

  it('declines tokens marked for rejection and publishes a decline event', async () => {
    const result = await service.authorize({
      ...authorizeCommand,
      paymentToken: 'tok_decline_card',
    });

    expect(result).toMatchObject({
      ok: true,
      data: { status: 'DECLINED', currency: 'PLN' },
    });
    expect(events.appended).toMatchObject([{ type: DOMAIN_EVENTS.PAYMENT_DECLINED }]);
    expect(eventBus.published).toEqual(events.appended);
  });
});

describe('PaymentController', () => {
  let controller: PaymentController;
  let payments: PaymentServiceMock;

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [PaymentController],
      providers: [{ provide: PaymentService, useClass: PaymentServiceMock }],
    }).compile();

    controller = moduleRef.get(PaymentController);
    payments = moduleRef.get<PaymentServiceMock>(PaymentService);
  });

  it('passes authorization envelopes to the payment service', async () => {
    const response = ok(paymentRecord());
    payments.authorize.mockResolvedValue(response);

    await expect(controller.authorize({ payload: authorizeCommand })).resolves.toBe(response);
    expect(payments.authorize).toHaveBeenCalledWith(authorizeCommand);
  });
});
