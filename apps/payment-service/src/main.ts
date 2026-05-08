import 'reflect-metadata';
import { PAYMENT_QUEUE } from '@windly/common/messaging/patterns';
import { listenRmqMicroservice } from '@windly/common/messaging/rmq-microservice';
import { AppModule } from './app.module';

async function bootstrap(): Promise<void> {
  process.env.SERVICE_NAME = process.env.SERVICE_NAME ?? 'payment-service';
  await listenRmqMicroservice(AppModule, PAYMENT_QUEUE);
}

void bootstrap();
