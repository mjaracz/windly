import type { DomainEvent } from '@windly/common/events/domain-event';

type EventHandler = (event: DomainEvent) => Promise<void>;

interface Subscription {
  queue: string;
  bindings: string[];
  handler: EventHandler;
}

export class EventBusMock {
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
