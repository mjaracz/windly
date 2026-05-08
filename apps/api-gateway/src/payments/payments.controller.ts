import { Body, Controller, Inject, Post } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { ApiCreatedResponse, ApiTags } from '@nestjs/swagger';
import { PAYMENT_PATTERNS } from '@windsurf/common/messaging/patterns';
import { sendRpc } from '@windsurf/common/messaging/send-rpc';
import { unwrapRpc } from '@windsurf/common/messaging/unwrap-rpc';
import { PAYMENT_CLIENT } from '../client-tokens';
import { AuthorizePaymentDto } from './dto/authorize-payment.dto';

@ApiTags('payments')
@Controller('payments')
export class PaymentsController {
  constructor(@Inject(PAYMENT_CLIENT) private readonly paymentClient: ClientProxy) {}

  @Post('authorizations')
  @ApiCreatedResponse({ description: 'Authorizes payment through the payment worker.' })
  async authorize(@Body() dto: AuthorizePaymentDto): Promise<unknown> {
    return unwrapRpc(
      await sendRpc(this.paymentClient, PAYMENT_PATTERNS.AUTHORIZE, { payload: dto }),
    );
  }
}
