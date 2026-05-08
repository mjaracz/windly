import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { createTypeOrmOptions } from '@windsurf/common/config/typeorm-options';
import { EventSourcingModule } from '@windsurf/common/events/event-sourcing.module';
import { InventoryController } from './inventory.controller';
import { InventoryStockEntity } from './inventory-stock.entity';
import { InventoryEventSubscriber } from './inventory-event.subscriber';
import { InventoryService } from './inventory.service';

@Module({
  imports: [
    TypeOrmModule.forRoot(createTypeOrmOptions('inventory', [InventoryStockEntity])),
    TypeOrmModule.forFeature([InventoryStockEntity]),
    EventSourcingModule,
  ],
  controllers: [InventoryController],
  providers: [InventoryService, InventoryEventSubscriber],
})
export class AppModule {}
