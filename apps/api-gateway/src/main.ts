import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { configureApiGatewayApp } from './configure-app';

async function bootstrap(): Promise<void> {
  process.env.SERVICE_NAME = process.env.SERVICE_NAME ?? 'api-gateway';

  const app = await NestFactory.create(AppModule);
  app.enableShutdownHooks();
  configureApiGatewayApp(app);

  const swaggerConfig = new DocumentBuilder()
    .setTitle('Windsurfing Commerce API')
    .setDescription('REST-only API Gateway for domain-oriented NestJS workers.')
    .setVersion('0.1.0')
    .addTag('catalog')
    .addTag('inventory')
    .addTag('commerce')
    .addTag('payments')
    .build();

  SwaggerModule.setup('/docs', app, SwaggerModule.createDocument(app, swaggerConfig));

  await app.listen(Number(process.env.PORT ?? 3000), '0.0.0.0');
}

void bootstrap();
