import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { rmqServerOptions } from '@windsurf/common/messaging/client-options';
import { PAYMENT_QUEUE } from '@windsurf/common/messaging/patterns';
import { AppModule } from './app.module';

async function bootstrap(): Promise<void> {
  process.env.SERVICE_NAME = process.env.SERVICE_NAME ?? 'payment-service';
  const app = await NestFactory.createMicroservice(AppModule, rmqServerOptions(PAYMENT_QUEUE));
  await app.listen();
}

void bootstrap();
