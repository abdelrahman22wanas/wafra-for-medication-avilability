import {
  BadRequestException,
  Body,
  Controller,
  Post,
} from '@nestjs/common';
import { CatalogueService } from './catalogue.service.js';
import type { MedicineRecord } from './equivalence-engine.js';

@Controller('catalogue')
export class CatalogueController {
  constructor(private readonly catalogueService: CatalogueService) {}

  @Post('import')
  importCsv(@Body('csvContent') csvContent: string) {
    if (typeof csvContent !== 'string' || !csvContent.trim()) {
      throw new BadRequestException('csvContent must be a non-empty string.');
    }

    try {
      return this.catalogueService.importCsv(csvContent);
    } catch (error) {
      throw new BadRequestException(
        error instanceof Error ? error.message : 'CSV import failed.',
      );
    }
  }

  @Post('quality-report')
  qualityReport(@Body('csvContent') csvContent: string) {
    if (typeof csvContent !== 'string' || !csvContent.trim()) {
      throw new BadRequestException('csvContent must be a non-empty string.');
    }

    try {
      return this.catalogueService.getQualityReport(csvContent);
    } catch (error) {
      throw new BadRequestException(
        error instanceof Error ? error.message : 'Quality report failed.',
      );
    }
  }

  @Post('prescription-report')
  prescriptionReport(@Body('medicines') medicines: unknown) {
    if (!Array.isArray(medicines)) {
      throw new BadRequestException('medicines must be an array.');
    }

    for (const medicine of medicines) {
      if (
        !medicine ||
        typeof medicine.medicineName !== 'string' ||
        !(
          typeof medicine.requiresPrescription === 'boolean' ||
          medicine.requiresPrescription === null
        )
      ) {
        throw new BadRequestException('Invalid prescription medicine data.');
      }
    }

    return this.catalogueService.getPrescriptionReport(medicines);
  }

  @Post('equivalents')
  findEquivalent(@Body() body: {
    target: MedicineRecord;
    medicines: MedicineRecord[];
  }) {
    if (
      !body?.target ||
      !Array.isArray(body.medicines) ||
      !body.target.id ||
      !body.target.activeIngredient ||
      !body.target.strength ||
      !body.target.form
    ) {
      throw new BadRequestException('Invalid medicine equivalence data.');
    }

    return this.catalogueService.findEquivalent(
      body.target,
      body.medicines,
    );
  }
}
