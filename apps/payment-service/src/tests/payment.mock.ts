import { RepositoryMock } from '../../../testing/src/tests/repository.mock';
import type { PaymentRecordEntity } from '../payment-record.entity';
import type { PaymentService } from '../payment.service';

export class PaymentRecordRepositoryMock extends RepositoryMock<PaymentRecordEntity> {
  constructor() {
    super('paymentId');
  }
}

export class PaymentServiceMock implements Pick<PaymentService, 'authorize'> {
  readonly authorize = jest.fn();
}

export function paymentRecord(
  overrides: Partial<PaymentRecordEntity> = {},
): PaymentRecordEntity {
  return {
    paymentId: 'payment-1',
    orderId: 'order-1',
    amountCents: 1_500,
    currency: 'PLN',
    status: 'AUTHORIZED',
    providerReference: 'provider-1',
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    ...overrides,
  };
}
