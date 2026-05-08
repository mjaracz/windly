import 'reflect-metadata';
import { COMMERCE_QUEUE } from '@windly/common/messaging/patterns';
import { listenRmqMicroservice } from '@windly/common/messaging/rmq-microservice';
import { AppModule } from './app.module';

async function bootstrap(): Promise<void> {
  process.env.SERVICE_NAME = process.env.SERVICE_NAME ?? 'commerce-service';
  await listenRmqMicroservice(AppModule, COMMERCE_QUEUE);
}

void bootstrap();
