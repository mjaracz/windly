import type { AppendEventInput, DomainEvent } from '@windly/common/events/domain-event';

export class EventStoreMock {
  readonly appended: DomainEvent[] = [];

  async append<TPayload>(input: AppendEventInput<TPayload>): Promise<DomainEvent<TPayload>> {
    const version =
      this.appended.filter(
        (event) =>
          event.aggregateType === input.aggregateType && event.aggregateId === input.aggregateId,
      ).length + 1;

    const event: DomainEvent<TPayload> = {
      eventId: `event-${this.appended.length + 1}`,
      type: input.type,
      aggregateId: input.aggregateId,
      aggregateType: input.aggregateType,
      version,
      occurredAt: new Date(0).toISOString(),
      payload: input.payload,
      metadata: input.metadata,
    };

    this.appended.push(event);
    return event;
  }
}
