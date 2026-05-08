import 'reflect-metadata';
import { INVENTORY_QUEUE } from '@windsurf/common/messaging/patterns';
import { listenRmqMicroservice } from '@windsurf/common/messaging/rmq-microservice';
import { AppModule } from './app.module';

async function bootstrap(): Promise<void> {
  process.env.SERVICE_NAME = process.env.SERVICE_NAME ?? 'inventory-service';
  await listenRmqMicroservice(AppModule, INVENTORY_QUEUE);
}

void bootstrap();
