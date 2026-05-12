import { RepositoryMock } from '../../../testing/src/tests/repository.mock';
import type { CatalogItemEntity } from '../catalog-item.entity';
import type { CatalogService } from '../catalog.service';

export class CatalogItemRepositoryMock extends RepositoryMock<CatalogItemEntity> {
  constructor() {
    super('productId');
  }
}

export class CatalogServiceMock implements Pick<CatalogService, 'create' | 'get' | 'list'> {
  readonly create = jest.fn();
  readonly get = jest.fn();
  readonly list = jest.fn();
}

export function catalogItem(overrides: Partial<CatalogItemEntity> = {}): CatalogItemEntity {
  return {
    productId: 'ITEM-001',
    name: 'Trail Bike',
    description: 'All terrain bike',
    category: 'cycling',
    purchasePriceCents: 120_000,
    rentalPricePerDayCents: 2_500,
    currency: 'PLN',
    rentable: true,
    purchasable: true,
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    updatedAt: new Date('2026-01-01T00:00:00.000Z'),
    ...overrides,
  };
}
