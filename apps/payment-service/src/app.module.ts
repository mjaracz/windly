import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { createTypeOrmOptions } from '@windsurf/common/config/typeorm-options';
import { EventSourcingModule } from '@windsurf/common/events/event-sourcing.module';
import { PaymentController } from './payment.controller';
import { PaymentRecordEntity } from './payment-record.entity';
import { PaymentService } from './payment.service';

@Module({
  imports: [
    TypeOrmModule.forRoot(createTypeOrmOptions('payments', [PaymentRecordEntity])),
    TypeOrmModule.forFeature([PaymentRecordEntity]),
    EventSourcingModule,
  ],
  controllers: [PaymentController],
  providers: [PaymentService],
})
export class AppModule {}
