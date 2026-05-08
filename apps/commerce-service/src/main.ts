import 'reflect-metadata';
import { COMMERCE_QUEUE } from '@windsurf/common/messaging/patterns';
import { listenRmqMicroservice } from '@windsurf/common/messaging/rmq-microservice';
import { AppModule } from './app.module';

async function bootstrap(): Promise<void> {
  process.env.SERVICE_NAME = process.env.SERVICE_NAME ?? 'commerce-service';
  await listenRmqMicroservice(AppModule, COMMERCE_QUEUE);
}

void bootstrap();
