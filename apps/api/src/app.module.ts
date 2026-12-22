import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AccountModule } from './modules/account/account.module.js';
import { OpeningHoursModule } from './modules/opening-hours/opening-hours.module.js';
import { StockModule } from './modules/stock/stock.module.js';
import { VerificationModule } from './modules/verification/verification.module.js';
import { PrismaModule } from './prisma/prisma.service.js';

@Module({
  imports: [
    PrismaModule,
    AccountModule, // S1 · M1 (also the global AuthGuard)
    VerificationModule, // S2 · M1
    StockModule, // S8 · M5
    OpeningHoursModule, // S11 · M5
    // Add your module here in your own PR, one line each.
  ],
  controllers: [AppController],
})
export class AppModule {}
