import type { RmqOptions } from '@nestjs/microservices';
import { Transport } from '@nestjs/microservices';

export function rmqClientOptions(queue: string): RmqOptions {
  return rmqOptions(queue, true);
}

export function rmqServerOptions(queue: string): RmqOptions {
  return rmqOptions(queue, true);
}

function rmqOptions(queue: string, noAck: boolean): RmqOptions {
  return {
    transport: Transport.RMQ,
    options: {
      urls: [process.env.RABBITMQ_URL ?? 'amqp://guest:guest@localhost:5672'],
      queue,
      queueOptions: {
        durable: true,
      },
      noAck,
    },
  };
}
