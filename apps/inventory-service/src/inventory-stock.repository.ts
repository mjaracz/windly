import { Inject, Injectable } from '@nestjs/common';
import {
  ColumnMap,
  EntityMapping,
  KnexEntityRepository,
  toDate,
} from '@windly/common/database/knex.repository';
import { KNEX, KNEX_SCHEMA_READY } from '@windly/common/database/knex.tokens';
import { DATABASE_TABLES } from '@windly/common/database/schema';
import type { Knex } from 'knex';
import { InventoryStockEntity } from './inventory-stock.entity';

interface InventoryStockRow {
  sku: string;
  availableUnits: number;
  reservedUnits: number;
  createdAt: Date;
  updatedAt: Date;
}

const inventoryColumns = {
  productId: 'sku',
  availableUnits: 'availableUnits',
  reservedUnits: 'reservedUnits',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt',
} satisfies ColumnMap<InventoryStockEntity>;

const inventoryMapping: EntityMapping<InventoryStockEntity, InventoryStockRow> = {
  tableName: DATABASE_TABLES.inventoryStock,
  primaryKey: 'productId',
  primaryColumn: 'sku',
  createdAtKey: 'createdAt',
  updatedAtKey: 'updatedAt',
  columns: inventoryColumns,
  toRow: (entity) => ({
    sku: entity.productId,
    availableUnits: entity.availableUnits,
    reservedUnits: entity.reservedUnits,
    createdAt: entity.createdAt,
    updatedAt: entity.updatedAt,
  }),
  toEntity: (row) => ({
    productId: row.sku,
    availableUnits: row.availableUnits,
    reservedUnits: row.reservedUnits,
    createdAt: toDate(row.createdAt),
    updatedAt: toDate(row.updatedAt),
  }),
};

@Injectable()
export class InventoryStockRepository extends KnexEntityRepository<
  InventoryStockEntity,
  InventoryStockRow
> {
  constructor(
    @Inject(KNEX)
    db: Knex,
    @Inject(KNEX_SCHEMA_READY)
    schemaReady: true,
  ) {
    void schemaReady;
    super(db, inventoryMapping);
  }
}
