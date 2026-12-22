import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AccountModule } from './modules/account/account.module.js';
import { InformationModule } from './modules/information/information.module.js';
import { SearchModule } from './modules/search/search.module.js';
import { StubsModule } from './modules/search/stubs/stubs.module.js';
import { VerificationModule } from './modules/verification/verification.module.js';
import { PrismaModule } from './prisma/prisma.service.js';

@Module({
  imports: [
    PrismaModule,
    AccountModule, // S1 · M1 (also the global AuthGuard)
    VerificationModule, // S2 · M1
    StubsModule, // stands in for M3 (catalogue) and M5 (stock) until they are merged
    SearchModule, // S5 · M2; before InformationModule: 'medicines/common' must match before 'medicines/:id'
    InformationModule, // S6 · M2
    // Add your module here in your own PR, one line each.
  ],
  controllers: [AppController],
})
export class AppModule {}
