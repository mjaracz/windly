import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { createTypeOrmOptions } from '@windly/common/config/typeorm-options';
import { EventSourcingModule } from '@windly/common/events/event-sourcing.module';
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
