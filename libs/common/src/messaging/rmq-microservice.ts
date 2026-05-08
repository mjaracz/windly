import { Logger } from '@nestjs/common';
import type { INestMicroservice, Type } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { rmqServerOptions } from './client-options';

const DEFAULT_RMQ_LISTEN_ATTEMPTS = 20;
const DEFAULT_RMQ_LISTEN_RETRY_DELAY_MS = 1_000;

export async function listenRmqMicroservice(
  module: Type<unknown>,
  queue: string,
): Promise<INestMicroservice> {
  const logger = new Logger('RmqMicroserviceBootstrap');
  const attempts = positiveInteger(
    process.env.RMQ_LISTEN_ATTEMPTS ?? process.env.AMQP_CONNECT_ATTEMPTS,
    DEFAULT_RMQ_LISTEN_ATTEMPTS,
  );
  const retryDelayMs = positiveInteger(
    process.env.RMQ_LISTEN_RETRY_DELAY_MS ?? process.env.AMQP_CONNECT_RETRY_DELAY_MS,
    DEFAULT_RMQ_LISTEN_RETRY_DELAY_MS,
  );
  let lastError: unknown;

  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    let app: INestMicroservice | undefined;

    try {
      app = await NestFactory.createMicroservice(module, rmqServerOptions(queue));
      await app.listen();
      return app;
    } catch (error) {
      lastError = error;
      logger.warn(
        `RMQ listen attempt ${attempt}/${attempts} for ${queue} failed: ${errorMessage(error)}`,
      );

      await closeQuietly(app, logger);

      if (attempt < attempts) {
        await delay(retryDelayMs);
      }
    }
  }

  throw lastError;
}

async function closeQuietly(
  app: INestMicroservice | undefined,
  logger: Logger,
): Promise<void> {
  try {
    await app?.close();
  } catch (error) {
    logger.warn(`Failed to close RMQ microservice after startup failure: ${errorMessage(error)}`);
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
