import { Test } from '@nestjs/testing';
import { PAYMENT_PATTERNS } from '@windly/common/messaging/patterns';
import { ok } from '@windly/common/messaging/rpc';
import { of } from 'rxjs';
import { PAYMENT_CLIENT } from '../../client-tokens';
import type { AuthorizePaymentDto } from '../dto/authorize-payment.dto';
import { PaymentsController } from '../payments.controller';
import { GatewayClientMock } from '../../app/tests/api-gateway.mock';

describe('PaymentsController', () => {
  let controller: PaymentsController;
  let client: GatewayClientMock;

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [PaymentsController],
      providers: [{ provide: PAYMENT_CLIENT, useClass: GatewayClientMock }],
    }).compile();

    controller = moduleRef.get(PaymentsController);
    client = moduleRef.get<GatewayClientMock>(PAYMENT_CLIENT);
    client.setResolver((pattern) => of(ok({ pattern, paymentId: 'payment-1' })));
  });

  it('authorizes payments through the payment worker', async () => {
    const dto: AuthorizePaymentDto = {
      orderId: 'order-1',
      amountCents: 1_500,
      currency: 'PLN',
      paymentToken: 'tok_success',
    };

    await expect(controller.authorize(dto)).resolves.toEqual({
      pattern: PAYMENT_PATTERNS.AUTHORIZE,
      paymentId: 'payment-1',
    });
    expect(client.sent).toEqual([
      { pattern: PAYMENT_PATTERNS.AUTHORIZE, payload: { payload: dto } },
    ]);
  });
});
