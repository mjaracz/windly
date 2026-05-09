import { randomUUID } from 'node:crypto';
import { Inject, Injectable } from '@nestjs/common';
import type { Knex } from 'knex';
import { toJsonb } from '../database/knex.repository';
import { KNEX, KNEX_SCHEMA_READY } from '../database/knex.tokens';
import { DATABASE_TABLES } from '../database/schema';
import { AppendEventInput, DomainEvent } from './domain-event';

@Injectable()
export class EventStoreService {
  constructor(
    @Inject(KNEX)
    private readonly db: Knex,
    @Inject(KNEX_SCHEMA_READY)
    private readonly schemaReady: true,
  ) {}

  async append<TPayload>(input: AppendEventInput<TPayload>): Promise<DomainEvent<TPayload>> {
    void this.schemaReady;

    return this.db.transaction(async (transaction) => {
      await transaction.raw('select pg_advisory_xact_lock(hashtext(?))', [
        `${input.aggregateType}:${input.aggregateId}`,
      ]);

      const version = await this.nextVersion(
        transaction,
        input.aggregateType,
        input.aggregateId,
      );
      const event: DomainEvent<TPayload> = {
        eventId: randomUUID(),
        type: input.type,
        aggregateId: input.aggregateId,
        aggregateType: input.aggregateType,
        version,
        occurredAt: new Date().toISOString(),
        payload: input.payload,
        metadata: input.metadata,
      };

      await transaction<StoredEventRow>(DATABASE_TABLES.eventStore).insert({
        id: randomUUID(),
        eventId: event.eventId,
        type: event.type,
        aggregateId: event.aggregateId,
        aggregateType: event.aggregateType,
        version: event.version,
        payload: toJsonb(event.payload),
        metadata: toJsonb(event.metadata ?? {}),
        occurredAt: new Date(event.occurredAt),
      });

      return event;
    });
  }

  private async nextVersion(
    transaction: Knex.Transaction,
    aggregateType: string,
    aggregateId: string,
  ): Promise<number> {
    const latest = await transaction<StoredEventRow>(DATABASE_TABLES.eventStore)
      .where({ aggregateType, aggregateId })
      .max<{ version?: string | number | null }>({ version: 'version' })
      .first();

    return Number(latest?.version ?? 0) + 1;
  }
}

interface StoredEventRow {
  id: string;
  eventId: string;
  type: string;
  aggregateId: string;
  aggregateType: string;
  version: number;
  payload: Record<string, unknown> | string;
  metadata: Record<string, unknown> | string;
  occurredAt: Date;
}
