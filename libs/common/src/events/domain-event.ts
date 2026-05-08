export interface DomainEvent<TPayload = unknown> {
  eventId: string;
  type: string;
  aggregateId: string;
  aggregateType: string;
  version: number;
  occurredAt: string;
  payload: TPayload;
  metadata?: {
    correlationId?: string;
    causationId?: string;
    source?: string;
  };
}

export interface AppendEventInput<TPayload = unknown> {
  type: string;
  aggregateId: string;
  aggregateType: string;
  payload: TPayload;
  metadata?: DomainEvent['metadata'];
}
