import { type INestApplication, ValidationPipe } from '@nestjs/common';
import { configureApiGatewayApp } from '../../configure-app';
import { ApiGatewayApplicationMock } from './api-gateway.mock';

describe('configureApiGatewayApp', () => {
  const originalCorsOrigin = process.env.CORS_ORIGIN;
  const originalCorsOrigins = process.env.CORS_ORIGINS;

  afterEach(() => {
    restoreEnv('CORS_ORIGIN', originalCorsOrigin);
    restoreEnv('CORS_ORIGINS', originalCorsOrigins);
  });

  it('enables permissive CORS and validation when no origins are configured', () => {
    delete process.env.CORS_ORIGIN;
    delete process.env.CORS_ORIGINS;
    const app = new ApiGatewayApplicationMock();

    configureApiGatewayApp(app as unknown as INestApplication);

    expect(app.enableCors).toHaveBeenCalledWith(
      expect.objectContaining({
        origin: true,
        credentials: true,
        allowedHeaders: ['Content-Type', 'Authorization'],
      }),
    );
    expect(app.useGlobalPipes).toHaveBeenCalledWith(expect.any(ValidationPipe));
  });

  it('uses configured CORS origins when they are present', () => {
    process.env.CORS_ORIGINS = 'https://app.example.test, http://localhost:3000, ';
    const app = new ApiGatewayApplicationMock();

    configureApiGatewayApp(app as unknown as INestApplication);

    expect(app.enableCors).toHaveBeenCalledWith(
      expect.objectContaining({
        origin: ['https://app.example.test', 'http://localhost:3000'],
      }),
    );
  });
});

function restoreEnv(key: 'CORS_ORIGIN' | 'CORS_ORIGINS', value: string | undefined): void {
  if (value === undefined) {
    delete process.env[key];
    return;
  }

  process.env[key] = value;
}
