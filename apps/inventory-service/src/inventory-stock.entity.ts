import type { TableDefinition } from '@windly/common/database/schema';
import { DATABASE_TABLES } from '@windly/common/database/schema';

export class InventoryStockEntity {
  productId: string;

  availableUnits: number;

  reservedUnits: number;

  createdAt: Date;

  updatedAt: Date;
}

export const inventoryStockTable: TableDefinition = {
  name: DATABASE_TABLES.inventoryStock,
  createTable: (table, db) => {
    table.string('sku').primary();
    table.integer('availableUnits').notNullable().defaultTo(0);
    table.integer('reservedUnits').notNullable().defaultTo(0);
    table.timestamp('createdAt', { useTz: true }).notNullable().defaultTo(db.fn.now());
    table.timestamp('updatedAt', { useTz: true }).notNullable().defaultTo(db.fn.now());
  },
};
