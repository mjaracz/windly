import type { TypeOrmModuleOptions } from '@nestjs/typeorm';
import { StoredEventEntity } from '../events/stored-event.entity';

type TypeOrmEntities = NonNullable<TypeOrmModuleOptions['entities']>;

export function createTypeOrmOptions(serviceName: string, entities: TypeOrmEntities): TypeOrmModuleOptions {
  const domainEntities = Array.isArray(entities) ? entities : [entities];

  return {
    type: 'postgres',
    host: process.env.DB_HOST ?? 'localhost',
    port: Number(process.env.DB_PORT ?? 5432),
    username: process.env.DB_USERNAME ?? 'windsurf',
    password: process.env.DB_PASSWORD ?? 'windsurf',
    database: process.env.DB_NAME ?? serviceName.replace(/-/g, '_'),
    synchronize: (process.env.TYPEORM_SYNC ?? 'true') === 'true',
    logging: (process.env.TYPEORM_LOGGING ?? 'false') === 'true',
    entities: [StoredEventEntity, ...domainEntities] as TypeOrmEntities,
  };
}
