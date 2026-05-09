import { DynamicModule, Global, Inject, Injectable, Module, OnApplicationShutdown } from '@nestjs/common';
import knex, { Knex } from 'knex';
import { storedEventsTable } from '../events/stored-event.entity';
import { KNEX, KNEX_SCHEMA_READY } from './knex.tokens';
import { createKnexConfig, shouldSynchronizeSchema } from './knex-options';
import { ensureDatabaseSchema, TableDefinition } from './schema';

@Global()
@Module({})
export class KnexModule {
  static forRoot(
    serviceName: string,
    tableDefinitions: readonly TableDefinition[] = [],
  ): DynamicModule {
    const allTables = [storedEventsTable, ...tableDefinitions];

    return {
      module: KnexModule,
      providers: [
        {
          provide: KNEX,
          useFactory: () => knex(createKnexConfig(serviceName)),
        },
        {
          provide: KNEX_SCHEMA_READY,
          inject: [KNEX],
          useFactory: async (db: Knex) => {
            if (shouldSynchronizeSchema()) {
              await ensureDatabaseSchema(db, allTables);
            }

            return true;
          },
        },
        KnexShutdown,
      ],
      exports: [KNEX, KNEX_SCHEMA_READY],
    };
  }
}

@Injectable()
class KnexShutdown implements OnApplicationShutdown {
  constructor(@Inject(KNEX) private readonly db: Knex) {}

  async onApplicationShutdown(): Promise<void> {
    await this.db.destroy();
  }
}
