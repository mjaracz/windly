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
import { RentalAgreementEntity } from './rental-agreement.entity';

interface RentalAgreementRow {
  rentalId: string;
  customerEmail: string;
  productId: string;
  quantity: number;
  startsOn: Date | string;
  endsOn: Date | string;
  status: 'CONFIRMED' | 'CANCELLED' | 'COMPLETED';
  currency: string;
  rentalPricePerDayCents: number;
  totalAmountCents: number;
  createdAt: Date;
  updatedAt: Date;
}

const rentalAgreementColumns = {
  rentalId: 'rentalId',
  customerEmail: 'customerEmail',
  productId: 'productId',
  quantity: 'quantity',
  startsOn: 'startsOn',
  endsOn: 'endsOn',
  status: 'status',
  currency: 'currency',
  rentalPricePerDayCents: 'rentalPricePerDayCents',
  totalAmountCents: 'totalAmountCents',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt',
} satisfies ColumnMap<RentalAgreementEntity>;

const rentalAgreementMapping: EntityMapping<RentalAgreementEntity, RentalAgreementRow> = {
  tableName: DATABASE_TABLES.rentalAgreements,
  primaryKey: 'rentalId',
  primaryColumn: 'rentalId',
  createdAtKey: 'createdAt',
  updatedAtKey: 'updatedAt',
  columns: rentalAgreementColumns,
  toRow: (entity) => ({
    rentalId: entity.rentalId,
    customerEmail: entity.customerEmail,
    productId: entity.productId,
    quantity: entity.quantity,
    startsOn: entity.startsOn,
    endsOn: entity.endsOn,
    status: entity.status,
    currency: entity.currency,
    rentalPricePerDayCents: entity.rentalPricePerDayCents,
    totalAmountCents: entity.totalAmountCents,
    createdAt: entity.createdAt,
    updatedAt: entity.updatedAt,
  }),
  toEntity: (row) => ({
    rentalId: row.rentalId,
    customerEmail: row.customerEmail,
    productId: row.productId,
    quantity: row.quantity,
    startsOn: toDate(row.startsOn),
    endsOn: toDate(row.endsOn),
    status: row.status,
    currency: row.currency,
    rentalPricePerDayCents: row.rentalPricePerDayCents,
    totalAmountCents: row.totalAmountCents,
    createdAt: toDate(row.createdAt),
    updatedAt: toDate(row.updatedAt),
  }),
};

@Injectable()
export class RentalAgreementsRepository extends KnexEntityRepository<
  RentalAgreementEntity,
  RentalAgreementRow
> {
  constructor(
    @Inject(KNEX)
    db: Knex,
    @Inject(KNEX_SCHEMA_READY)
    schemaReady: true,
  ) {
    void schemaReady;
    super(db, rentalAgreementMapping);
  }
}
