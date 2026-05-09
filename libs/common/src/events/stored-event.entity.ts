import type { TableDefinition } from '../database/schema';
import { DATABASE_TABLES } from '../database/schema';

export class StoredEventEntity {
  id: string;

  eventId: string;

  type: string;

  aggregateId: string;

  aggregateType: string;

  version: number;

  payload: Record<string, unknown>;

  metadata: Record<string, unknown>;

  occurredAt: Date;
}

export const storedEventsTable: TableDefinition = {
  name: DATABASE_TABLES.eventStore,
  createTable: (table, db) => {
    table.uuid('id').primary();
    table.string('eventId').notNullable().unique();
    table.string('type').notNullable();
    table.string('aggregateId').notNullable();
    table.string('aggregateType').notNullable();
    table.integer('version').notNullable();
    table.jsonb('payload').notNullable();
    table.jsonb('metadata').notNullable().defaultTo(db.raw("'{}'::jsonb"));
    table.timestamp('occurredAt', { useTz: true }).notNullable();

    table.unique(['aggregateType', 'aggregateId', 'version']);
    table.index(['type', 'occurredAt']);
  },
};
