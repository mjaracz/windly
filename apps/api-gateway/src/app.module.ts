import { Module } from '@nestjs/common';
import { ClientsModule } from '@nestjs/microservices';
import { HealthController } from '@windsurf/common/http/health.controller';
import { MetricsController } from '@windsurf/common/http/metrics.controller';
import {
  CATALOG_QUEUE,
  COMMERCE_QUEUE,
  INVENTORY_QUEUE,
  PAYMENT_QUEUE,
} from '@windsurf/common/messaging/patterns';
import { rmqClientOptions } from '@windsurf/common/messaging/client-options';
import { CatalogController } from './catalog/catalog.controller';
import { CommerceController } from './commerce/commerce.controller';
import { InventoryController } from './inventory/inventory.controller';
import { PaymentsController } from './payments/payments.controller';
import {
  CATALOG_CLIENT,
  COMMERCE_CLIENT,
  INVENTORY_CLIENT,
  PAYMENT_CLIENT,
} from './client-tokens';

@Module({
  imports: [
    ClientsModule.register([
      { name: CATALOG_CLIENT, ...rmqClientOptions(CATALOG_QUEUE) },
      { name: INVENTORY_CLIENT, ...rmqClientOptions(INVENTORY_QUEUE) },
      { name: COMMERCE_CLIENT, ...rmqClientOptions(COMMERCE_QUEUE) },
      { name: PAYMENT_CLIENT, ...rmqClientOptions(PAYMENT_QUEUE) },
    ]),
  ],
  controllers: [
    HealthController,
    MetricsController,
    CatalogController,
    InventoryController,
    CommerceController,
    PaymentsController,
  ],
})
export class AppModule {}
