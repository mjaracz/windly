import 'reflect-metadata';
import { INVENTORY_QUEUE } from '@windly/common/messaging/patterns';
import { listenRmqMicroservice } from '@windly/common/messaging/rmq-microservice';
import { AppModule } from './app.module';

async function bootstrap(): Promise<void> {
  process.env.SERVICE_NAME = process.env.SERVICE_NAME ?? 'inventory-service';
  await listenRmqMicroservice(AppModule, INVENTORY_QUEUE);
}

void bootstrap();
