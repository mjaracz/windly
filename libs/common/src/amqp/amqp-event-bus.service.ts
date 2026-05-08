import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import amqp, { Channel, ChannelModel, ConsumeMessage } from 'amqplib';
import { DomainEvent } from '../events/domain-event';

type DomainEventHandler = (event: DomainEvent) => Promise<void>;

@Injectable()
export class AmqpEventBusService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(AmqpEventBusService.name);
  private readonly url = process.env.RABBITMQ_URL ?? 'amqp://guest:guest@localhost:5672';
  private readonly exchange = process.env.AMQP_EVENT_EXCHANGE ?? 'windsurf.events';
  private readonly connectAttempts = positiveInteger(process.env.AMQP_CONNECT_ATTEMPTS, 20);
  private readonly connectRetryDelayMs = positiveInteger(
    process.env.AMQP_CONNECT_RETRY_DELAY_MS,
    1_000,
  );
  private connection?: ChannelModel;
  private channel?: Channel;
  private connecting?: Promise<void>;

  async onModuleInit(): Promise<void> {
    await this.connect();
  }

  async onModuleDestroy(): Promise<void> {
    await this.channel?.close();
    await this.connection?.close();
  }

  async publish(event: DomainEvent): Promise<void> {
    const channel = await this.getChannel();
    const payload = Buffer.from(JSON.stringify(event));

    channel.publish(this.exchange, event.type, payload, {
      contentType: 'application/json',
      deliveryMode: 2,
      messageId: event.eventId,
      timestamp: Date.parse(event.occurredAt),
      headers: {
        aggregateId: event.aggregateId,
        aggregateType: event.aggregateType,
        version: event.version,
      },
    });
  }

  async subscribe(queue: string, bindings: string[], handler: DomainEventHandler): Promise<void> {
    const channel = await this.getChannel();
    await channel.assertQueue(queue, { durable: true });

    for (const binding of bindings) {
      await channel.bindQueue(queue, this.exchange, binding);
    }

    await channel.consume(queue, (message) => this.handleMessage(message, handler), {
      noAck: false,
    });
  }

  private async handleMessage(
    message: ConsumeMessage | null,
    handler: DomainEventHandler,
  ): Promise<void> {
    if (!message) {
      return;
    }

    try {
      const event = JSON.parse(message.content.toString('utf8')) as DomainEvent;
      await handler(event);
      this.channel?.ack(message);
    } catch (error) {
      this.logger.error('Failed to process AMQP domain event', error);
      this.channel?.nack(message, false, false);
    }
  }

  private async getChannel(): Promise<Channel> {
    await this.connect();

    if (!this.channel) {
      throw new Error('AMQP channel was not initialized');
    }

    return this.channel;
  }

  private async connect(): Promise<void> {
    if (this.channel) {
      return;
    }

    this.connecting ??= this.connectWithRetry().finally(() => {
      this.connecting = undefined;
    });

    await this.connecting;
  }

  private async connectWithRetry(): Promise<void> {
    let lastError: unknown;

    for (let attempt = 1; attempt <= this.connectAttempts; attempt += 1) {
      try {
        const connection = await amqp.connect(this.url);
        const channel = await connection.createChannel();
        await channel.assertExchange(this.exchange, 'topic', { durable: true });

        this.connection = connection;
        this.channel = channel;

        connection.on('error', (error) => {
          this.logger.error('AMQP connection error', error);
        });
        connection.on('close', () => {
          this.channel = undefined;
          this.connection = undefined;
        });
        return;
      } catch (error) {
        lastError = error;
        this.logger.warn(
          `AMQP connection attempt ${attempt}/${this.connectAttempts} failed: ${errorMessage(error)}`,
        );

        if (attempt < this.connectAttempts) {
          await delay(this.connectRetryDelayMs);
        }
      }
    }

    throw lastError;
  }
}

function positiveInteger(value: string | undefined, fallback: number): number {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function delay(milliseconds: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, milliseconds);
  });
}
