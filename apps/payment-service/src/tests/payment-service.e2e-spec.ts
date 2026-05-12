import { getRepositoryToken } from '@nestjs/typeorm';
import { AmqpEventBusService } from '@windly/common/amqp/amqp-event-bus.service';
import { EventStoreService } from '@windly/common/events/event-store.service';
import { DOMAIN_EVENTS, PAYMENT_PATTERNS } from '@windly/common/messaging/patterns';
import type { RpcResult } from '@windly/common/messaging/rpc';
import { firstValueFrom } from 'rxjs';
import {
  createTestingModule,
  FakeEventBus,
  FakeEventStore,
  InMemoryRepository,
  type StartedMicroservice,
  startTcpMicroservice,
} from '../../../testing/src/tests/e2e-fakes';
import { PaymentController } from '../payment.controller';
import { PaymentRecordEntity } from '../payment-record.entity';
import { PaymentService } from '../payment.service';

describe('payment-service e2e', () => {
  let started: StartedMicroservice | undefined;
  let eventBus: FakeEventBus;

  beforeEach(async () => {
    eventBus = new FakeEventBus();

    started = await startTcpMicroservice(
      createTestingModule({
        controllers: [PaymentController],
        providers: [
          PaymentService,
          { provide: getRepositoryToken(PaymentRecordEntity), useValue: new InMemoryRepository('paymentId') },
          { provide: EventStoreService, useValue: new FakeEventStore() },
          { provide: AmqpEventBusService, useValue: eventBus },
        ],
      }),
    );
  });

  afterEach(async () => {
    await started?.close();
  });

  it('authorizes payments and emits payment.authorized', async () => {
    const result = await firstValueFrom(
      started!.client.send<RpcResult<PaymentRecordEntity>>(PAYMENT_PATTERNS.AUTHORIZE, {
        payload: {
          orderId: 'order_123',
          amountCents: 489_900,
          currency: 'pln',
          paymentToken: 'tok_portfolio_success',
        },
      }),
    );

    expect(result.ok).toBe(true);
    expect(result.data?.status).toBe('AUTHORIZED');
    expect(result.data?.currency).toBe('PLN');
    expect(eventBus.published[0].type).toBe(DOMAIN_EVENTS.PAYMENT_AUTHORIZED);
  });

  it('declines payments when the PSP token asks for decline', async () => {
    const result = await firstValueFrom(
      started!.client.send<RpcResult<PaymentRecordEntity>>(PAYMENT_PATTERNS.AUTHORIZE, {
        payload: {
          orderId: 'order_123',
          amountCents: 489_900,
          currency: 'PLN',
          paymentToken: 'tok_decline',
        },
      }),
    );

    expect(result.ok).toBe(true);
    expect(result.data?.status).toBe('DECLINED');
    expect(eventBus.published[0].type).toBe(DOMAIN_EVENTS.PAYMENT_DECLINED);
  });
});
