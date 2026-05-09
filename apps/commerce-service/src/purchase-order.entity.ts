import type { TableDefinition } from '@windly/common/database/schema';
import { DATABASE_TABLES } from '@windly/common/database/schema';

export interface PurchaseOrderLine {
  productId: string;
  name: string;
  quantity: number;
  unitPriceCents: number;
  lineTotalCents: number;
}

export class PurchaseOrderEntity {
  orderId: string;

  customerEmail: string;

  status: 'PENDING_PAYMENT' | 'PAID' | 'CANCELLED';

  currency: string;

  totalAmountCents: number;

  lines: PurchaseOrderLine[];

  createdAt: Date;

  updatedAt: Date;
}

export const purchaseOrdersTable: TableDefinition = {
  name: DATABASE_TABLES.purchaseOrders,
  createTable: (table, db) => {
    table.string('orderId').primary();
    table.string('customerEmail').notNullable();
    table.string('status').notNullable();
    table.string('currency', 3).notNullable();
    table.integer('totalAmountCents').notNullable();
    table.jsonb('lines').notNullable();
    table.timestamp('createdAt', { useTz: true }).notNullable().defaultTo(db.fn.now());
    table.timestamp('updatedAt', { useTz: true }).notNullable().defaultTo(db.fn.now());

    table.index(['customerEmail']);
    table.index(['status', 'createdAt']);
  },
};
