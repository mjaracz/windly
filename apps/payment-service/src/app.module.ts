import { Module } from '@nestjs/common';
import { KnexModule } from '@windly/common/database/knex.module';
import { EventSourcingModule } from '@windly/common/events/event-sourcing.module';
import { PaymentController } from './payment.controller';
import { paymentRecordsTable } from './payment-record.entity';
import { PaymentRecordsRepository } from './payment-records.repository';
import { PaymentService } from './payment.service';

@Module({
  imports: [
    KnexModule.forRoot('payments', [paymentRecordsTable]),
    EventSourcingModule,
  ],
  controllers: [PaymentController],
  providers: [PaymentService, PaymentRecordsRepository],
})
export class AppModule {}
