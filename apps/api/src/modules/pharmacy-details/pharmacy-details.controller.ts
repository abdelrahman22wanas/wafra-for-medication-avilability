import { Controller, Get, Param } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { DetailsProvider } from './details-provider.js';

/** PharmacyDetailsController from PM2 S7 (UC8). */
@ApiTags('pharmacies')
@Controller('pharmacies')
export class PharmacyDetailsController {
  constructor(private readonly details: DetailsProvider) {}

  @Get(':id')
  get(@Param('id') id: string) {
    return this.details.get(id);
  }
}
