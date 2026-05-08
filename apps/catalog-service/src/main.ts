import 'reflect-metadata';
import { CATALOG_QUEUE } from '@windly/common/messaging/patterns';
import { listenRmqMicroservice } from '@windly/common/messaging/rmq-microservice';
import { AppModule } from './app.module';

async function bootstrap(): Promise<void> {
  process.env.SERVICE_NAME = process.env.SERVICE_NAME ?? 'catalog-service';
  await listenRmqMicroservice(AppModule, CATALOG_QUEUE);
}

void bootstrap();
