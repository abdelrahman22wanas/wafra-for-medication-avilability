import type { CatalogueImportReport } from './dataset-importer.js';

export interface CatalogueQualityReport {
  totalMedicines: number;
  validMedicines: number;
  flaggedMedicines: number;
  qualityPercentage: number;
  duplicateNames: string[];
  flaggedRows: {
    rowNumber: number;
    name: string;
    reason: string;
  }[];
}

export class QualityReporter {
  generate(report: CatalogueImportReport): CatalogueQualityReport {
    const counts = new Map<string, number>();

    for (const row of report.rows) {
      const key = row.name.trim().toLowerCase();
      if (key) counts.set(key, (counts.get(key) ?? 0) + 1);
    }

    const duplicateNames = [...counts.entries()]
      .filter(([, count]) => count > 1)
      .map(([name]) => name);

    const flaggedRows = report.rows
      .filter((row) => row.status === 'FLAGGED')
      .map((row) => ({
        rowNumber: row.rowNumber,
        name: row.name,
        reason: row.error ?? 'Invalid medicine data',
      }));

    return {
      totalMedicines: report.totalRows,
      validMedicines: report.parsedCount,
      flaggedMedicines: report.flaggedCount,
      qualityPercentage:
        report.totalRows === 0
          ? 0
          : Number(((report.parsedCount / report.totalRows) * 100).toFixed(2)),
      duplicateNames,
      flaggedRows,
    };
  }
}
