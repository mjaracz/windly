import type { TableDefinition } from '@windly/common/database/schema';
import { DATABASE_TABLES } from '@windly/common/database/schema';

export class PaymentRecordEntity {
  paymentId: string;

  orderId: string;

  amountCents: number;

  currency: string;

  status: 'AUTHORIZED' | 'DECLINED';

  providerReference: string;

  createdAt: Date;
}

export const paymentRecordsTable: TableDefinition = {
  name: DATABASE_TABLES.paymentRecords,
  createTable: (table, db) => {
    table.string('paymentId').primary();
    table.string('orderId').notNullable();
    table.integer('amountCents').notNullable();
    table.string('currency', 3).notNullable();
    table.string('status').notNullable();
    table.string('providerReference').notNullable();
    table.timestamp('createdAt', { useTz: true }).notNullable().defaultTo(db.fn.now());

    table.index(['orderId']);
    table.index(['status', 'createdAt']);
  },
};
