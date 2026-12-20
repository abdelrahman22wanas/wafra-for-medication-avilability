import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { CatalogueService } from './catalogue.service.js';

@Controller()
export class CatalogueController {
  constructor(private readonly catalogueService: CatalogueService) {}

  @Post('admin/catalogue/import')
  importCsv(@Body('csvContent') csvContent: string) {
    if (typeof csvContent !== 'string' || !csvContent.trim()) {
      throw new BadRequestException('csvContent must be a non-empty string.');
    }
    return this.catalogueService.importCsv(csvContent);
  }

  @Get('admin/catalogue/quality')
  qualityReport() {
    return this.catalogueService.getQualityReport();
  }

  @Put('admin/catalogue/:id/prescription')
  updatePrescription(
    @Param('id') id: string,
    @Body('requiresPrescription') requiresPrescription: boolean | null,
  ) {
    if (
      typeof requiresPrescription !== 'boolean' &&
      requiresPrescription !== null
    ) {
      throw new BadRequestException('requiresPrescription must be true, false or null');
    }
    return this.catalogueService.updatePrescription(id, requiresPrescription);
  }

  @Get('admin/catalogue/:id/changes')
  changes(@Param('id') id: string) {
    return this.catalogueService.getChanges(id);
  }

  @Get('medicines/:id/alternatives')
  alternatives(@Param('id') id: string) {
    return this.catalogueService.findAlternatives(id);
  }

  @Get('admin/equivalences')
  equivalences(@Query('productId') productId: string) {
    if (!productId) throw new BadRequestException('productId is required');
    return this.catalogueService.findAlternatives(productId);
  }

  @Post('admin/equivalences/confirm')
  confirmEquivalence(@Body() body: {
    productId: string;
    targetProductId: string;
    reason?: string;
  }) {
    if (!body?.productId || !body?.targetProductId) {
      throw new BadRequestException('productId and targetProductId are required');
    }
    return this.catalogueService.setEquivalenceOverride(
      body.productId, body.targetProductId, 'CONFIRM', body.reason,
    );
  }

  @Post('admin/equivalences/exclude')
  excludeEquivalence(@Body() body: {
    productId: string;
    targetProductId: string;
    reason?: string;
  }) {
    if (!body?.productId || !body?.targetProductId) {
      throw new BadRequestException('productId and targetProductId are required');
    }
    return this.catalogueService.setEquivalenceOverride(
      body.productId, body.targetProductId, 'EXCLUDE', body.reason,
    );
  }
}
