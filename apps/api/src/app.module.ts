import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AccountModule } from './modules/account/account.module.js';
import { VerificationModule } from './modules/verification/verification.module.js';
import { ReportsModule } from './modules/reports/reports.module.js';
import { SavedItemsModule } from './modules/saved-items/saved-items.module.js';
import { InsightsModule } from './modules/insights/insights.module.js';
import { PrismaModule } from './prisma/prisma.service.js';

@Module({
  imports: [
    PrismaModule,
    AccountModule,
    VerificationModule,
    ReportsModule,
    SavedItemsModule,
    InsightsModule,
  ],
  controllers: [AppController],
})
export class AppModule {}
