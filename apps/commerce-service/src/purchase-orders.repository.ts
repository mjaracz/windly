import { Inject, Injectable } from '@nestjs/common';
import {
  ColumnMap,
  EntityMapping,
  fromJsonb,
  KnexEntityRepository,
  toDate,
  toJsonb,
} from '@windly/common/database/knex.repository';
import { KNEX, KNEX_SCHEMA_READY } from '@windly/common/database/knex.tokens';
import { DATABASE_TABLES } from '@windly/common/database/schema';
import type { Knex } from 'knex';
import { PurchaseOrderEntity, PurchaseOrderLine } from './purchase-order.entity';

interface PurchaseOrderRow {
  orderId: string;
  customerEmail: string;
  status: 'PENDING_PAYMENT' | 'PAID' | 'CANCELLED';
  currency: string;
  totalAmountCents: number;
  lines: PurchaseOrderLine[] | string;
  createdAt: Date;
  updatedAt: Date;
}

const purchaseOrderColumns = {
  orderId: 'orderId',
  customerEmail: 'customerEmail',
  status: 'status',
  currency: 'currency',
  totalAmountCents: 'totalAmountCents',
  lines: 'lines',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt',
} satisfies ColumnMap<PurchaseOrderEntity>;

const purchaseOrderMapping: EntityMapping<PurchaseOrderEntity, PurchaseOrderRow> = {
  tableName: DATABASE_TABLES.purchaseOrders,
  primaryKey: 'orderId',
  primaryColumn: 'orderId',
  createdAtKey: 'createdAt',
  updatedAtKey: 'updatedAt',
  columns: purchaseOrderColumns,
  toRow: (entity) => ({
    orderId: entity.orderId,
    customerEmail: entity.customerEmail,
    status: entity.status,
    currency: entity.currency,
    totalAmountCents: entity.totalAmountCents,
    lines: toJsonb(entity.lines),
    createdAt: entity.createdAt,
    updatedAt: entity.updatedAt,
  }),
  toEntity: (row) => ({
    orderId: row.orderId,
    customerEmail: row.customerEmail,
    status: row.status,
    currency: row.currency,
    totalAmountCents: row.totalAmountCents,
    lines: fromJsonb<PurchaseOrderLine[]>(row.lines),
    createdAt: toDate(row.createdAt),
    updatedAt: toDate(row.updatedAt),
  }),
};

@Injectable()
export class PurchaseOrdersRepository extends KnexEntityRepository<
  PurchaseOrderEntity,
  PurchaseOrderRow
> {
  constructor(
    @Inject(KNEX)
    db: Knex,
    @Inject(KNEX_SCHEMA_READY)
    schemaReady: true,
  ) {
    void schemaReady;
    super(db, purchaseOrderMapping);
  }
}
