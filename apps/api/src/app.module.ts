import { type MiddlewareConsumer, Module, type NestModule } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { responseHeaders } from './common/response-headers.js';
import { AccountModule } from './modules/account/account.module.js';
import { CatalogueModule } from './modules/catalogue/catalogue.module.js';
import { DirectoryModule } from './modules/directory/directory.module.js';
import { InformationModule } from './modules/information/information.module.js';
import { PharmacyDetailsModule } from './modules/pharmacy-details/pharmacy-details.module.js';
import { SearchModule } from './modules/search/search.module.js';
import { OpeningHoursModule } from './modules/opening-hours/opening-hours.module.js';
import { StockModule } from './modules/stock/stock.module.js';
import { VerificationModule } from './modules/verification/verification.module.js';
import { ReportsModule } from './modules/reports/reports.module.js';
import { SavedItemsModule } from './modules/saved-items/saved-items.module.js';
import { InsightsModule } from './modules/insights/insights.module.js';
import { PaymentModule } from './modules/payment/payment.module.js';
import { PrismaModule } from './prisma/prisma.service.js';

@Module({
  imports: [
    PrismaModule,
    AccountModule, // S1 · M1 (also the global AuthGuard)
    VerificationModule, // S2 · M1
    ReportsModule, // S9 · M6
    SavedItemsModule, // S10 · M6
    InsightsModule, // S12 · M6
    DirectoryModule, // S3 · M3
    CatalogueModule, // S4 · M3
    SearchModule, // S5 · M2; before InformationModule: 'medicines/common' must match before 'medicines/:id'
    InformationModule, // S6 · M2
    PharmacyDetailsModule, // S7 · M4
    StockModule, // S8 · M5
    OpeningHoursModule, // S11 · M5
    PaymentModule, // S13 · M4
    // Add your module here in your own PR, one line each.
  ],
  controllers: [AppController],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(responseHeaders).forRoutes('{*path}');
  }
}
