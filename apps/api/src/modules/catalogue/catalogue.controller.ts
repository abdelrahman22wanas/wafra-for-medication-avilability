import {
  BadRequestException,
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
} from '@nestjs/common';
import { CatalogueService } from './catalogue.service.js';

@Controller('catalogue')
export class CatalogueController {
  constructor(private readonly catalogueService: CatalogueService) {}

  @Post('import')
  @HttpCode(HttpStatus.OK)
  importCsv(@Body('csvContent') csvContent: string) {
    if (typeof csvContent !== 'string' || !csvContent.trim()) {
      throw new BadRequestException('CSV content is required.');
    }

    try {
      return this.catalogueService.importCsv(csvContent);
    } catch (error) {
      if (error instanceof Error) {
        throw new BadRequestException(error.message);
      }

      throw error;
    }
  }
}
