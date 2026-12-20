import { NameParser, ParsedMedicineName } from './name-parser.js';

export interface CatalogueImportRow {
  rowNumber: number;
  name: string;
  parsedData: ParsedMedicineName | null;
  status: 'PARSED' | 'FLAGGED';
  error?: string;
}

export interface CatalogueImportReport {
  totalRows: number;
  parsedCount: number;
  flaggedCount: number;
  importRunId?: string;
  rows: CatalogueImportRow[];
}

export class DatasetImporter {
  constructor(private readonly nameParser = new NameParser()) {}

  importCsv(csvContent: string): CatalogueImportReport {
    const lines = csvContent
      .replace(/^\uFEFF/, '')
      .split(/\r?\n/)
      .filter((line) => line.trim().length > 0);

    if (lines.length < 2) {
      throw new Error('CSV file must contain a header and at least one row.');
    }

    const headers = this.parseCsvLine(lines[0]).map((header) =>
      header.trim().toLowerCase(),
    );

    const nameIndex = headers.findIndex((header) =>
      ['name', 'medicine_name', 'product_name', 'medicine'].includes(header),
    );

    if (nameIndex === -1) {
      throw new Error(
        'CSV must contain a name, medicine_name, product_name or medicine column.',
      );
    }

    const rows: CatalogueImportRow[] = lines.slice(1).map((line, index) => {
      const values = this.parseCsvLine(line);
      const name = (values[nameIndex] ?? '').trim();

      if (!name) {
        return {
          rowNumber: index + 2,
          name: '',
          parsedData: null,
          status: 'FLAGGED',
          error: 'Medicine name is empty.',
        };
      }

      const parsedData = this.nameParser.parse(name);

      return {
        rowNumber: index + 2,
        name,
        parsedData,
        status: parsedData.parsed ? 'PARSED' : 'FLAGGED',
        error: parsedData.parsed
          ? undefined
          : 'Could not detect both strength and medicine form.',
      };
    });

    const parsedCount = rows.filter(
      (row) => row.status === 'PARSED',
    ).length;

    return {
      totalRows: rows.length,
      parsedCount,
      flaggedCount: rows.length - parsedCount,
      rows,
    };
  }

  private parseCsvLine(line: string): string[] {
    const values: string[] = [];
    let current = '';
    let insideQuotes = false;

    for (let i = 0; i < line.length; i++) {
      const char = line[i];

      if (char === '"') {
        if (insideQuotes && line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          insideQuotes = !insideQuotes;
        }
      } else if (char === ',' && !insideQuotes) {
        values.push(current);
        current = '';
      } else {
        current += char;
      }
    }

    values.push(current);
    return values;
  }
}


