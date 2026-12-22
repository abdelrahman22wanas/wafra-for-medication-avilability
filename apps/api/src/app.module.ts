import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AccountModule } from './modules/account/account.module.js';
import { CatalogueModule } from './modules/catalogue/catalogue.module.js';
import { InformationModule } from './modules/information/information.module.js';
import { SearchModule } from './modules/search/search.module.js';
import { StubsModule } from './modules/search/stubs/stubs.module.js';
import { OpeningHoursModule } from './modules/opening-hours/opening-hours.module.js';
import { StockModule } from './modules/stock/stock.module.js';
import { VerificationModule } from './modules/verification/verification.module.js';
import { ReportsModule } from './modules/reports/reports.module.js';
import { SavedItemsModule } from './modules/saved-items/saved-items.module.js';
import { InsightsModule } from './modules/insights/insights.module.js';
import { PrismaModule } from './prisma/prisma.service.js';

@Module({
  imports: [
    PrismaModule,
    AccountModule, // S1 · M1 (also the global AuthGuard)
    VerificationModule, // S2 · M1
    ReportsModule, // S9 · M6
    SavedItemsModule, // S10 · M6
    InsightsModule, // S12 · M6
    CatalogueModule, // S4 · M3
    StubsModule, // stands in for M5's stock in search
    SearchModule, // S5 · M2; before InformationModule: 'medicines/common' must match before 'medicines/:id'
    InformationModule, // S6 · M2
    StockModule, // S8 · M5
    OpeningHoursModule, // S11 · M5
    // Add your module here in your own PR, one line each.
  ],
  controllers: [AppController],
})
export class AppModule {}
