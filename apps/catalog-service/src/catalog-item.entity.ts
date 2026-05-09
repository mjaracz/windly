import type { TableDefinition } from '@windly/common/database/schema';
import { DATABASE_TABLES } from '@windly/common/database/schema';

export class CatalogItemEntity {
  productId: string;

  name: string;

  description: string;

  category: string;

  purchasePriceCents: number;

  rentalPricePerDayCents: number;

  currency: string;

  rentable: boolean;

  purchasable: boolean;

  createdAt: Date;

  updatedAt: Date;
}

export const catalogItemsTable: TableDefinition = {
  name: DATABASE_TABLES.catalogItems,
  createTable: (table, db) => {
    table.string('sku').primary();
    table.string('name').notNullable();
    table.text('description').notNullable().defaultTo('');
    table.string('category').notNullable();
    table.integer('purchasePriceCents').notNullable();
    table.integer('rentalPricePerDayCents').notNullable();
    table.string('currency', 3).notNullable();
    table.boolean('rentable').notNullable();
    table.boolean('purchasable').notNullable();
    table.timestamp('createdAt', { useTz: true }).notNullable().defaultTo(db.fn.now());
    table.timestamp('updatedAt', { useTz: true }).notNullable().defaultTo(db.fn.now());

    table.index(['category', 'name']);
  },
};
