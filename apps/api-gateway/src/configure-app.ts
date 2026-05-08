import type { INestApplication } from '@nestjs/common';
import { ValidationPipe } from '@nestjs/common';

export function configureApiGatewayApp(app: INestApplication): void {
  app.enableCors({
    origin: corsOrigins(),
    methods: ['GET', 'HEAD', 'PUT', 'PATCH', 'POST', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true,
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    }),
  );
}

function corsOrigins(): string[] | true {
  const rawOrigins = process.env.CORS_ORIGIN ?? process.env.CORS_ORIGINS;
  const origins = rawOrigins
    ?.split(',')
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0);

  return origins && origins.length > 0 ? origins : true;
}
