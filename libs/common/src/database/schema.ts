import type { Knex } from 'knex';

export const DATABASE_TABLES = {
  catalogItems: 'catalog_items',
  eventStore: 'event_store',
  integrationDispatches: 'integration_dispatches',
  inventoryStock: 'inventory_stock',
  notificationLog: 'notification_log',
  paymentRecords: 'payment_records',
  purchaseOrders: 'purchase_orders',
  rentalAgreements: 'rental_agreements',
} as const;

export type DatabaseTableName = (typeof DATABASE_TABLES)[keyof typeof DATABASE_TABLES];

export interface TableDefinition {
  readonly name: DatabaseTableName;
  readonly createTable: (table: Knex.CreateTableBuilder, db: Knex) => void;
}

export async function ensureDatabaseSchema(
  db: Knex,
  tableDefinitions: readonly TableDefinition[],
): Promise<void> {
  const seen = new Set<DatabaseTableName>();

  for (const tableDefinition of tableDefinitions) {
    if (seen.has(tableDefinition.name)) {
      continue;
    }
    seen.add(tableDefinition.name);

    const exists = await db.schema.hasTable(tableDefinition.name);
    if (exists) {
      continue;
    }

    await db.schema.createTable(tableDefinition.name, (table) => {
      tableDefinition.createTable(table, db);
    });
  }
}
