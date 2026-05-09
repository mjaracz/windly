import { Module } from '@nestjs/common';
import { KnexModule } from '@windly/common/database/knex.module';
import { EventSourcingModule } from '@windly/common/events/event-sourcing.module';
import { InventoryController } from './inventory.controller';
import { inventoryStockTable } from './inventory-stock.entity';
import { InventoryStockRepository } from './inventory-stock.repository';
import { InventoryEventSubscriber } from './inventory-event.subscriber';
import { InventoryService } from './inventory.service';

@Module({
  imports: [
    KnexModule.forRoot('inventory', [inventoryStockTable]),
    EventSourcingModule,
  ],
  controllers: [InventoryController],
  providers: [InventoryService, InventoryEventSubscriber, InventoryStockRepository],
})
export class AppModule {}
