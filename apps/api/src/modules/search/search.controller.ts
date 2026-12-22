import { Body, Controller, Delete, Get, Param, Post, Query } from '@nestjs/common';
import { barcodeLinkSchema, barcodeParamSchema, searchQuerySchema, suggestQuerySchema } from '@wafra/shared';
import { z } from 'zod';
import { BarcodeResolver } from './barcode-resolver.js';
import { DeviceId } from './device-id.decorator.js';
import { HistoryManager } from './history-manager.js';
import { SearchEngine } from './search-engine.js';
import { SuggestionEngine } from './suggestion-engine.js';
import { ZodPipe } from '../../common/zod.pipe.js';
import { CatalogueCommon } from './common-medicines.provider.js';

@Controller()
export class SearchController {
  constructor(
    private readonly suggestions: SuggestionEngine,
    private readonly engine: SearchEngine,
    private readonly barcodes: BarcodeResolver,
    private readonly history: HistoryManager,
    private readonly common: CatalogueCommon,
  ) {}

  @Get('search/suggest')
  suggest(@Query(new ZodPipe(suggestQuerySchema)) q: z.infer<typeof suggestQuerySchema>) {
    return this.suggestions.suggest(q.q);
  }

  @Get('search')
  async search(
    @Query(new ZodPipe(searchQuerySchema)) q: z.infer<typeof searchQuerySchema>,
    @DeviceId() deviceId: string,
  ) {
    const results = await this.engine.search(q);
    await this.history.record(deviceId, q.q);
    return { query: q.q, count: results.length, results };
  }

  @Get('search/recent')
  recent(@DeviceId() deviceId: string) { return this.history.list(deviceId); }

  @Delete('search/recent')
  async clearRecent(@DeviceId() deviceId: string) { await this.history.clear(deviceId); return { ok: true }; }

  @Delete('search/recent/:id')
  async removeRecent(@Param('id') id: string, @DeviceId() deviceId: string) {
    await this.history.clear(deviceId, id);
    return { ok: true };
  }

  @Get('barcode/:code')
  barcode(@Param(new ZodPipe(barcodeParamSchema)) p: z.infer<typeof barcodeParamSchema>) {
    return this.barcodes.resolve(p.code);
  }

  @Post('barcode/link')
  linkBarcode(
    @Body(new ZodPipe(barcodeLinkSchema)) b: z.infer<typeof barcodeLinkSchema>,
    @DeviceId() deviceId: string,
  ) {
    return this.barcodes.link(b.code, b.productId, deviceId);
  }

  @Get('medicines/common')
  commonMedicines() { return this.common.list(); }
}
