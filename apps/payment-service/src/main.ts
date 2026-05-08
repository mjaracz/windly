import 'reflect-metadata';
import { PAYMENT_QUEUE } from '@windsurf/common/messaging/patterns';
import { listenRmqMicroservice } from '@windsurf/common/messaging/rmq-microservice';
import { AppModule } from './app.module';

async function bootstrap(): Promise<void> {
  process.env.SERVICE_NAME = process.env.SERVICE_NAME ?? 'payment-service';
  await listenRmqMicroservice(AppModule, PAYMENT_QUEUE);
}

void bootstrap();
