import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { PAYMENT_PATTERNS } from '@windsurf/common/messaging/patterns';
import { RpcEnvelope } from '@windsurf/common/messaging/rpc';
import { AuthorizePaymentCommand, PaymentService } from './payment.service';

@Controller()
export class PaymentController {
  constructor(private readonly payments: PaymentService) {}

  @MessagePattern(PAYMENT_PATTERNS.AUTHORIZE)
  authorize(@Payload() envelope: RpcEnvelope<AuthorizePaymentCommand>) {
    return this.payments.authorize(envelope.payload);
  }
}
