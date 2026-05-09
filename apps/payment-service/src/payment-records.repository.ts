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
import { PaymentRecordEntity } from './payment-record.entity';

interface PaymentRecordRow {
  paymentId: string;
  orderId: string;
  amountCents: number;
  currency: string;
  status: 'AUTHORIZED' | 'DECLINED';
  providerReference: string;
  createdAt: Date;
}

const paymentRecordColumns = {
  paymentId: 'paymentId',
  orderId: 'orderId',
  amountCents: 'amountCents',
  currency: 'currency',
  status: 'status',
  providerReference: 'providerReference',
  createdAt: 'createdAt',
} satisfies ColumnMap<PaymentRecordEntity>;

const paymentRecordMapping: EntityMapping<PaymentRecordEntity, PaymentRecordRow> = {
  tableName: DATABASE_TABLES.paymentRecords,
  primaryKey: 'paymentId',
  primaryColumn: 'paymentId',
  createdAtKey: 'createdAt',
  columns: paymentRecordColumns,
  toRow: (entity) => ({
    paymentId: entity.paymentId,
    orderId: entity.orderId,
    amountCents: entity.amountCents,
    currency: entity.currency,
    status: entity.status,
    providerReference: entity.providerReference,
    createdAt: entity.createdAt,
  }),
  toEntity: (row) => ({
    paymentId: row.paymentId,
    orderId: row.orderId,
    amountCents: row.amountCents,
    currency: row.currency,
    status: row.status,
    providerReference: row.providerReference,
    createdAt: toDate(row.createdAt),
  }),
};

@Injectable()
export class PaymentRecordsRepository extends KnexEntityRepository<
  PaymentRecordEntity,
  PaymentRecordRow
> {
  constructor(
    @Inject(KNEX)
    db: Knex,
    @Inject(KNEX_SCHEMA_READY)
    schemaReady: true,
  ) {
    void schemaReady;
    super(db, paymentRecordMapping);
  }
}
