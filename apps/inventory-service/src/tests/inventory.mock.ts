import { RepositoryMock } from '../../../testing/src/tests/repository.mock';
import type { InventoryStockEntity } from '../inventory-stock.entity';
import type { InventoryService } from '../inventory.service';

export class InventoryStockRepositoryMock extends RepositoryMock<InventoryStockEntity> {
  constructor() {
    super('productId');
  }
}

export class InventoryServiceMock
  implements Pick<InventoryService, 'adjustStock' | 'ensureProductId' | 'getStock' | 'reserve'>
{
  readonly adjustStock = jest.fn();
  readonly ensureProductId = jest.fn();
  readonly getStock = jest.fn();
  readonly reserve = jest.fn();
}

export function inventoryStock(
  overrides: Partial<InventoryStockEntity> = {},
): InventoryStockEntity {
  return {
    productId: 'ITEM-001',
    availableUnits: 10,
    reservedUnits: 0,
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    updatedAt: new Date('2026-01-01T00:00:00.000Z'),
    ...overrides,
  };
}
