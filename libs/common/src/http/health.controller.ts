import { Controller, Get } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

@ApiTags('operations')
@Controller('health')
export class HealthController {
  @Get()
  check(): { status: 'ok'; service: string; timestamp: string } {
    return {
      status: 'ok',
      service: process.env.SERVICE_NAME ?? 'api-gateway',
      timestamp: new Date().toISOString(),
    };
  }
}
