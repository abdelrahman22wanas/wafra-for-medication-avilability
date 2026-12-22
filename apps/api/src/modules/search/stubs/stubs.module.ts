import { Global, Module } from '@nestjs/common';
import { STOCK_READER, type StockReader } from '@wafra/shared';

/** Remove when search reads M5's StockService. */
const stockStub: StockReader = {
  getSummary: async () => ({ inStockCount: 0, needsCheckCount: 0 }),
  hasOpenPharmacyInStock: async () => false,
};

@Global()
@Module({
  providers: [{ provide: STOCK_READER, useValue: stockStub }],
  exports: [STOCK_READER],
})
export class StubsModule {}
