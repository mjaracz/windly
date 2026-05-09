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
import { NotificationLogEntity } from './notification-log.entity';

interface NotificationLogRow {
  id: string;
  eventId: string;
  eventType: string;
  channel: 'EMAIL' | 'OPS';
  recipient: string;
  status: 'QUEUED';
  payload: Record<string, unknown> | string;
  createdAt: Date;
}

const notificationLogColumns = {
  id: 'id',
  eventId: 'eventId',
  eventType: 'eventType',
  channel: 'channel',
  recipient: 'recipient',
  status: 'status',
  payload: 'payload',
  createdAt: 'createdAt',
} satisfies ColumnMap<NotificationLogEntity>;

const notificationLogMapping: EntityMapping<NotificationLogEntity, NotificationLogRow> = {
  tableName: DATABASE_TABLES.notificationLog,
  primaryKey: 'id',
  primaryColumn: 'id',
  generatedPrimaryKey: true,
  createdAtKey: 'createdAt',
  columns: notificationLogColumns,
  toRow: (entity) => ({
    id: entity.id,
    eventId: entity.eventId,
    eventType: entity.eventType,
    channel: entity.channel,
    recipient: entity.recipient,
    status: entity.status,
    payload: toJsonb(entity.payload),
    createdAt: entity.createdAt,
  }),
  toEntity: (row) => ({
    id: row.id,
    eventId: row.eventId,
    eventType: row.eventType,
    channel: row.channel,
    recipient: row.recipient,
    status: row.status,
    payload: fromJsonb<Record<string, unknown>>(row.payload),
    createdAt: toDate(row.createdAt),
  }),
};

@Injectable()
export class NotificationLogRepository extends KnexEntityRepository<
  NotificationLogEntity,
  NotificationLogRow
> {
  constructor(
    @Inject(KNEX)
    db: Knex,
    @Inject(KNEX_SCHEMA_READY)
    schemaReady: true,
  ) {
    void schemaReady;
    super(db, notificationLogMapping);
  }
}
