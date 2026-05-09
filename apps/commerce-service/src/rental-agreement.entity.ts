import type { TableDefinition } from '@windly/common/database/schema';
import { DATABASE_TABLES } from '@windly/common/database/schema';

export class RentalAgreementEntity {
  rentalId: string;

  customerEmail: string;

  productId: string;

  quantity: number;

  startsOn: Date;

  endsOn: Date;

  status: 'CONFIRMED' | 'CANCELLED' | 'COMPLETED';

  currency: string;

  rentalPricePerDayCents: number;

  totalAmountCents: number;

  createdAt: Date;

  updatedAt: Date;
}

export const rentalAgreementsTable: TableDefinition = {
  name: DATABASE_TABLES.rentalAgreements,
  createTable: (table, db) => {
    table.string('rentalId').primary();
    table.string('customerEmail').notNullable();
    table.string('productId').notNullable();
    table.integer('quantity').notNullable();
    table.date('startsOn').notNullable();
    table.date('endsOn').notNullable();
    table.string('status').notNullable();
    table.string('currency', 3).notNullable();
    table.integer('rentalPricePerDayCents').notNullable();
    table.integer('totalAmountCents').notNullable();
    table.timestamp('createdAt', { useTz: true }).notNullable().defaultTo(db.fn.now());
    table.timestamp('updatedAt', { useTz: true }).notNullable().defaultTo(db.fn.now());

    table.index(['customerEmail']);
    table.index(['productId', 'startsOn', 'endsOn']);
  },
};
