import { Injectable } from '@nestjs/common';
import {
  DatasetImporter,
  CatalogueImportReport,
} from './dataset-importer.js';
import { QualityReporter } from './quality-reporter.js';
import {
  PrescriptionManager,
  PrescriptionMedicine,
} from './prescription-manager.js';
import {
  EquivalenceEngine,
  MedicineRecord,
} from './equivalence-engine.js';

@Injectable()
export class CatalogueService {
  private readonly importer = new DatasetImporter();
  private readonly qualityReporter = new QualityReporter();
  private readonly prescriptionManager = new PrescriptionManager();
  private readonly equivalenceEngine = new EquivalenceEngine();

  importCsv(csvContent: string): CatalogueImportReport {
    return this.importer.importCsv(csvContent);
  }

  getQualityReport(csvContent: string) {
    return this.qualityReporter.generate(this.importCsv(csvContent));
  }

  getPrescriptionReport(medicines: PrescriptionMedicine[]) {
    return this.prescriptionManager.generateReport(medicines);
  }

  findEquivalent(target: MedicineRecord, medicines: MedicineRecord[]) {
    return this.equivalenceEngine.findEquivalent(target, medicines);
  }
}
