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
import { IntegrationDispatchEntity } from './integration-dispatch.entity';

interface IntegrationDispatchRow {
  id: string;
  eventId: string;
  eventType: string;
  target: 'SOAP_ERP' | 'S3_EXPORT';
  status: 'SENT' | 'SKIPPED' | 'FAILED';
  externalReference: string;
  payload: Record<string, unknown> | string;
  createdAt: Date;
}

const integrationDispatchColumns = {
  id: 'id',
  eventId: 'eventId',
  eventType: 'eventType',
  target: 'target',
  status: 'status',
  externalReference: 'externalReference',
  payload: 'payload',
  createdAt: 'createdAt',
} satisfies ColumnMap<IntegrationDispatchEntity>;

const integrationDispatchMapping: EntityMapping<
  IntegrationDispatchEntity,
  IntegrationDispatchRow
> = {
  tableName: DATABASE_TABLES.integrationDispatches,
  primaryKey: 'id',
  primaryColumn: 'id',
  generatedPrimaryKey: true,
  createdAtKey: 'createdAt',
  columns: integrationDispatchColumns,
  toRow: (entity) => ({
    id: entity.id,
    eventId: entity.eventId,
    eventType: entity.eventType,
    target: entity.target,
    status: entity.status,
    externalReference: entity.externalReference,
    payload: toJsonb(entity.payload),
    createdAt: entity.createdAt,
  }),
  toEntity: (row) => ({
    id: row.id,
    eventId: row.eventId,
    eventType: row.eventType,
    target: row.target,
    status: row.status,
    externalReference: row.externalReference,
    payload: fromJsonb<Record<string, unknown>>(row.payload),
    createdAt: toDate(row.createdAt),
  }),
};

@Injectable()
export class IntegrationDispatchRepository extends KnexEntityRepository<
  IntegrationDispatchEntity,
  IntegrationDispatchRow
> {
  constructor(
    @Inject(KNEX)
    db: Knex,
    @Inject(KNEX_SCHEMA_READY)
    schemaReady: true,
  ) {
    void schemaReady;
    super(db, integrationDispatchMapping);
  }
}
