import { randomUUID } from 'node:crypto';
import net from 'node:net';
import type { INestMicroservice } from '@nestjs/common';
import type { ClientProxy } from '@nestjs/microservices';
import { ClientProxyFactory, Transport } from '@nestjs/microservices';
import { Test } from '@nestjs/testing';
import type { TestingModuleBuilder } from '@nestjs/testing';
import type { DomainEvent, AppendEventInput } from '@windsurf/common/events/domain-event';
import type { Observable } from 'rxjs';

type Where<T extends object> = Partial<T>;
type SortDirection = 'ASC' | 'DESC';

export class InMemoryRepository<T extends object> {
  private readonly rows: T[] = [];

  constructor(private readonly primaryKey: keyof T) {}

  create(input: Partial<T>): T {
    return input as T;
  }

  async save(entity: T): Promise<T> {
    if (entity[this.primaryKey] === undefined) {
      Object.assign(entity, { [this.primaryKey]: randomUUID() });
    }

    const existingIndex = this.rows.findIndex(
      (row) => row[this.primaryKey] === entity[this.primaryKey],
    );

    if (existingIndex >= 0) {
      this.rows[existingIndex] = { ...this.rows[existingIndex], ...entity };
      return this.rows[existingIndex];
    }

    this.rows.push(entity);
    return entity;
  }

  async findOneBy(where: Where<T>): Promise<T | null> {
    return this.rows.find((row) => matchesWhere(row, where)) ?? null;
  }

  async findOne(options: {
    where: Where<T>;
    order?: Partial<Record<keyof T, SortDirection>>;
  }): Promise<T | null> {
    const found = this.rows.filter((row) => matchesWhere(row, options.where));
    const ordered = sortRows(found, options.order);

    return ordered[0] ?? null;
  }

  async find(options?: { order?: Partial<Record<keyof T, SortDirection>> }): Promise<T[]> {
    return sortRows([...this.rows], options?.order);
  }

  all(): T[] {
    return [...this.rows];
  }
}

export class FakeEventStore {
  readonly events: DomainEvent[] = [];

  async append(input: AppendEventInput): Promise<DomainEvent> {
    const version =
      this.events.filter(
        (event) =>
          event.aggregateType === input.aggregateType && event.aggregateId === input.aggregateId,
      ).length + 1;

    const event: DomainEvent = {
      eventId: randomUUID(),
      type: input.type,
      aggregateId: input.aggregateId,
      aggregateType: input.aggregateType,
      version,
      occurredAt: new Date().toISOString(),
      payload: input.payload,
      metadata: input.metadata,
    };

    this.events.push(event);
    return event;
  }
}

type EventHandler = (event: DomainEvent) => Promise<void>;

interface Subscription {
  queue: string;
  bindings: string[];
  handler: EventHandler;
}

export class FakeEventBus {
  readonly published: DomainEvent[] = [];
  readonly subscriptions: Subscription[] = [];

  async publish(event: DomainEvent): Promise<void> {
    this.published.push(event);
  }

  async subscribe(queue: string, bindings: string[], handler: EventHandler): Promise<void> {
    this.subscriptions.push({ queue, bindings, handler });
  }

  async emit(event: DomainEvent): Promise<void> {
    for (const subscription of this.subscriptions) {
      if (subscription.bindings.some((binding) => topicMatches(binding, event.type))) {
        await subscription.handler(event);
      }
    }
  }
}

export interface StartedMicroservice {
  app: INestMicroservice;
  client: ClientProxy;
  close: () => Promise<void>;
}

export async function startTcpMicroservice(
  moduleBuilder: TestingModuleBuilder,
): Promise<StartedMicroservice> {
  const moduleRef = await moduleBuilder.compile();
  const port = await getAvailablePort();
  const app = moduleRef.createNestMicroservice({
    transport: Transport.TCP,
    options: {
      host: '127.0.0.1',
      port,
    },
  });

  await app.listen();

  const client = ClientProxyFactory.create({
    transport: Transport.TCP,
    options: {
      host: '127.0.0.1',
      port,
    },
  });
  await client.connect();

  return {
    app,
    client,
    close: async () => {
      await client.close();
      await app.close();
    },
  };
}

export function createTestingModule(metadata: Parameters<typeof Test.createTestingModule>[0]) {
  return Test.createTestingModule(metadata);
}

export function rpcClient(
  resolver: (pattern: string, payload: unknown) => Observable<unknown>,
): Pick<ClientProxy, 'send'> {
  return {
    send: <TResult = unknown>(pattern: string, payload: unknown): Observable<TResult> =>
      resolver(pattern, payload) as Observable<TResult>,
  };
}

function matchesWhere<T extends object>(row: T, where: Where<T>): boolean {
  return Object.entries(where).every(([key, value]) => row[key as keyof T] === value);
}

function sortRows<T extends object>(
  rows: T[],
  order?: Partial<Record<keyof T, SortDirection>>,
): T[] {
  if (!order) {
    return rows;
  }

  const entries = Object.entries(order) as Array<[keyof T, SortDirection]>;
  return rows.sort((left, right) => {
    for (const [key, direction] of entries) {
      const leftValue = left[key];
      const rightValue = right[key];
      if (leftValue === rightValue) {
        continue;
      }

      const comparison = String(leftValue).localeCompare(String(rightValue));
      return direction === 'ASC' ? comparison : -comparison;
    }

    return 0;
  });
}

function topicMatches(binding: string, topic: string): boolean {
  const expression = new RegExp(
    `^${binding
      .split('.')
      .map((part) => {
        if (part === '*') {
          return '[^.]+';
        }
        if (part === '#') {
          return '.*';
        }
        return part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      })
      .join('\\.')}$`,
  );

  return expression.test(topic);
}

function getAvailablePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.unref();
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      server.close(() => {
        if (address && typeof address === 'object') {
          resolve(address.port);
          return;
        }

        reject(new Error('Unable to allocate a TCP port for e2e test.'));
      });
    });
  });
}
