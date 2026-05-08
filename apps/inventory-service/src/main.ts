import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { rmqServerOptions } from '@windsurf/common/messaging/client-options';
import { INVENTORY_QUEUE } from '@windsurf/common/messaging/patterns';
import { AppModule } from './app.module';

async function bootstrap(): Promise<void> {
  process.env.SERVICE_NAME = process.env.SERVICE_NAME ?? 'inventory-service';
  const app = await NestFactory.createMicroservice(AppModule, rmqServerOptions(INVENTORY_QUEUE));
  await app.listen();
}

void bootstrap();
