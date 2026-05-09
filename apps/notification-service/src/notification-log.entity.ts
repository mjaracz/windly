import type { TableDefinition } from '@windly/common/database/schema';
import { DATABASE_TABLES } from '@windly/common/database/schema';

export class NotificationLogEntity {
  id: string;

  eventId: string;

  eventType: string;

  channel: 'EMAIL' | 'OPS';

  recipient: string;

  status: 'QUEUED';

  payload: Record<string, unknown>;

  createdAt: Date;
}

export const notificationLogTable: TableDefinition = {
  name: DATABASE_TABLES.notificationLog,
  createTable: (table, db) => {
    table.uuid('id').primary();
    table.string('eventId').notNullable();
    table.string('eventType').notNullable();
    table.string('channel').notNullable();
    table.string('recipient').notNullable();
    table.string('status').notNullable();
    table.jsonb('payload').notNullable();
    table.timestamp('createdAt', { useTz: true }).notNullable().defaultTo(db.fn.now());

    table.index(['eventId']);
    table.index(['recipient', 'createdAt']);
  },
};
