import { randomUUID } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AppendEventInput, DomainEvent } from './domain-event';
import { StoredEventEntity } from './stored-event.entity';

@Injectable()
export class EventStoreService {
  constructor(
    @InjectRepository(StoredEventEntity)
    private readonly events: Repository<StoredEventEntity>,
  ) {}

  async append<TPayload>(input: AppendEventInput<TPayload>): Promise<DomainEvent<TPayload>> {
    const version = await this.nextVersion(input.aggregateType, input.aggregateId);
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

    await this.events.save(
      this.events.create({
        eventId: event.eventId,
        type: event.type,
        aggregateId: event.aggregateId,
        aggregateType: event.aggregateType,
        version: event.version,
        payload: event.payload as Record<string, unknown>,
        metadata: event.metadata ?? {},
        occurredAt: new Date(event.occurredAt),
      }),
    );

    return event;
  }

  private async nextVersion(aggregateType: string, aggregateId: string): Promise<number> {
    const latest = await this.events.findOne({
      where: { aggregateType, aggregateId },
      order: { version: 'DESC' },
    });

    return (latest?.version ?? 0) + 1;
  }
}
