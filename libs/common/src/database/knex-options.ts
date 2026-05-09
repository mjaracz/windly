import type { Knex } from 'knex';

export function createKnexConfig(serviceName: string): Knex.Config {
  return {
    client: 'pg',
    connection: {
      host: process.env.DB_HOST ?? 'localhost',
      port: Number(process.env.DB_PORT ?? 5432),
      user: process.env.DB_USERNAME ?? 'windly',
      password: process.env.DB_PASSWORD ?? 'windly',
      database: process.env.DB_NAME ?? serviceName.replace(/-/g, '_'),
      ssl: parseBoolean(process.env.DB_SSL, false)
        ? { rejectUnauthorized: parseBoolean(process.env.DB_SSL_REJECT_UNAUTHORIZED, true) }
        : false,
    },
    pool: {
      min: Number(process.env.DB_POOL_MIN ?? 0),
      max: Number(process.env.DB_POOL_MAX ?? 10),
    },
    acquireConnectionTimeout: Number(process.env.DB_ACQUIRE_TIMEOUT_MS ?? 10_000),
    debug: parseBoolean(process.env.KNEX_DEBUG, false),
  };
}

export function shouldSynchronizeSchema(): boolean {
  return parseBoolean(process.env.KNEX_SYNC, true);
}

function parseBoolean(value: string | undefined, fallback: boolean): boolean {
  if (value === undefined) {
    return fallback;
  }

  return ['1', 'true', 'yes', 'on'].includes(value.toLowerCase());
}
