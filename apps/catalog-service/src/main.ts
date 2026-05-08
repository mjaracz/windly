import 'reflect-metadata';
import { CATALOG_QUEUE } from '@windsurf/common/messaging/patterns';
import { listenRmqMicroservice } from '@windsurf/common/messaging/rmq-microservice';
import { AppModule } from './app.module';

async function bootstrap(): Promise<void> {
  process.env.SERVICE_NAME = process.env.SERVICE_NAME ?? 'catalog-service';
  await listenRmqMicroservice(AppModule, CATALOG_QUEUE);
}

void bootstrap();
