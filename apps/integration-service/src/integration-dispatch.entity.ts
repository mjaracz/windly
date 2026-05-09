import type { TableDefinition } from '@windly/common/database/schema';
import { DATABASE_TABLES } from '@windly/common/database/schema';

export class IntegrationDispatchEntity {
  id: string;

  eventId: string;

  eventType: string;

  target: 'SOAP_ERP' | 'S3_EXPORT';

  status: 'SENT' | 'SKIPPED' | 'FAILED';

  externalReference: string;

  payload: Record<string, unknown>;

  createdAt: Date;
}

export const integrationDispatchesTable: TableDefinition = {
  name: DATABASE_TABLES.integrationDispatches,
  createTable: (table, db) => {
    table.uuid('id').primary();
    table.string('eventId').notNullable();
    table.string('eventType').notNullable();
    table.string('target').notNullable();
    table.string('status').notNullable();
    table.string('externalReference').notNullable().defaultTo('');
    table.jsonb('payload').notNullable();
    table.timestamp('createdAt', { useTz: true }).notNullable().defaultTo(db.fn.now());

    table.index(['eventId']);
    table.index(['target', 'createdAt']);
  },
};
