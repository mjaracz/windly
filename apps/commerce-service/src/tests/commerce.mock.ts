import { RepositoryMock } from '../../../testing/src/tests/repository.mock';
import type { PurchaseOrderEntity } from '../purchase-order.entity';
import type { RentalAgreementEntity } from '../rental-agreement.entity';
import type { CommerceService } from '../commerce.service';

export class PurchaseOrderRepositoryMock extends RepositoryMock<PurchaseOrderEntity> {
  constructor() {
    super('orderId');
  }
}

export class RentalAgreementRepositoryMock extends RepositoryMock<RentalAgreementEntity> {
  constructor() {
    super('rentalId');
  }
}

export class CommerceServiceMock
  implements
    Pick<
      CommerceService,
      'createRental' | 'getOrder' | 'markOrderCancelled' | 'markOrderPaid' | 'placeOrder'
    >
{
  readonly createRental = jest.fn();
  readonly getOrder = jest.fn();
  readonly markOrderCancelled = jest.fn();
  readonly markOrderPaid = jest.fn();
  readonly placeOrder = jest.fn();
}

export function purchaseOrder(
  overrides: Partial<PurchaseOrderEntity> = {},
): PurchaseOrderEntity {
  return {
    orderId: 'order-1',
    customerEmail: 'customer@example.com',
    status: 'PENDING_PAYMENT',
    currency: 'PLN',
    totalAmountCents: 12_000,
    lines: [
      {
        productId: 'ITEM-001',
        name: 'Trail Bike',
        quantity: 1,
        unitPriceCents: 12_000,
        lineTotalCents: 12_000,
      },
    ],
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    updatedAt: new Date('2026-01-01T00:00:00.000Z'),
    ...overrides,
  };
}

export function rentalAgreement(
  overrides: Partial<RentalAgreementEntity> = {},
): RentalAgreementEntity {
  return {
    rentalId: 'rental-1',
    customerEmail: 'customer@example.com',
    productId: 'ITEM-001',
    quantity: 1,
    startsOn: new Date('2026-01-01T00:00:00.000Z'),
    endsOn: new Date('2026-01-04T00:00:00.000Z'),
    status: 'CONFIRMED',
    currency: 'PLN',
    rentalPricePerDayCents: 2_500,
    totalAmountCents: 7_500,
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    updatedAt: new Date('2026-01-01T00:00:00.000Z'),
    ...overrides,
  };
}
