import { Injectable } from '@nestjs/common';
import {
  DatasetImporter,
  CatalogueImportReport,
} from './dataset-importer.js';

@Injectable()
export class CatalogueService {
  private readonly importer = new DatasetImporter();

  importCsv(csvContent: string): CatalogueImportReport {
    return this.importer.importCsv(csvContent);
  }
}
