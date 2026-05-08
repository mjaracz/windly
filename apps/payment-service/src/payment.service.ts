import { randomUUID } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { AmqpEventBusService } from '@windsurf/common/amqp/amqp-event-bus.service';
import { EventStoreService } from '@windsurf/common/events/event-store.service';
import { DOMAIN_EVENTS } from '@windsurf/common/messaging/patterns';
import { ok, RpcResult } from '@windsurf/common/messaging/rpc';
import { Repository } from 'typeorm';
import { PaymentRecordEntity } from './payment-record.entity';

export interface AuthorizePaymentCommand {
  orderId: string;
  amountCents: number;
  currency: string;
  paymentToken: string;
}

@Injectable()
export class PaymentService {
  constructor(
    @InjectRepository(PaymentRecordEntity)
    private readonly records: Repository<PaymentRecordEntity>,
    private readonly events: EventStoreService,
    private readonly eventBus: AmqpEventBusService,
  ) {}

  async authorize(command: AuthorizePaymentCommand): Promise<RpcResult<PaymentRecordEntity>> {
    const status = command.paymentToken.includes('decline') ? 'DECLINED' : 'AUTHORIZED';
    const payment = this.records.create({
      paymentId: `payment_${randomUUID()}`,
      orderId: command.orderId,
      amountCents: command.amountCents,
      currency: command.currency.toUpperCase(),
      status,
      providerReference: `mock_psp_${randomUUID()}`,
    });

    const event = await this.events.append({
      type: status === 'AUTHORIZED' ? DOMAIN_EVENTS.PAYMENT_AUTHORIZED : DOMAIN_EVENTS.PAYMENT_DECLINED,
      aggregateId: payment.paymentId,
      aggregateType: 'payment',
      payload: payment,
    });

    await this.records.save(payment);
    await this.eventBus.publish(event);

    return ok(payment);
  }
}
