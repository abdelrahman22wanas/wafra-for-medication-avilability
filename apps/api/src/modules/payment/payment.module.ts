import { Module } from '@nestjs/common';
import { StockModule } from '../stock/stock.module.js';
import { VerificationModule } from '../verification/verification.module.js';
import { OrderManager } from './order.manager.js';
import { OrderRepository } from './order.repository.js';
import { PaymentController, PharmacyOrderController } from './payment.controller.js';

// Still to add for card payments: PaymobClient, the callback route (with CallbackVerifier) and D9.
@Module({
  imports: [StockModule, VerificationModule],
  controllers: [PaymentController, PharmacyOrderController],
  providers: [OrderManager, OrderRepository],
})
export class PaymentModule {}
