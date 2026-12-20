import { NameParser, ParsedMedicineName } from './name-parser.js';

export interface CatalogueImportRow {
  rowNumber: number;
  name: string;
  tradeNameAr: string | null;
  activeIngredients: string[];
  price: number | null;
  barcode: string | null;
  requiresPrescription: boolean | null;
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

    const findColumn = (aliases: string[]) =>
      headers.findIndex((header) => aliases.includes(header));

    const nameIndex = findColumn([
      'name', 'medicine_name', 'product_name', 'medicine', 'trade_name',
    ]);

    if (nameIndex === -1) {
      throw new Error(
        'CSV must contain a name, medicine_name, product_name or medicine column.',
      );
    }

    const arabicNameIndex = findColumn([
      'trade_name_ar', 'name_ar', 'arabic_name', 'medicine_name_ar',
    ]);

    const ingredientIndex = findColumn([
      'active_ingredient', 'active_ingredients', 'ingredient',
      'ingredients', 'generic_name',
    ]);

    const priceIndex = findColumn(['price', 'unit_price']);
    const barcodeIndex = findColumn(['barcode', 'gtin', 'ean']);
    const prescriptionIndex = findColumn([
      'requires_prescription', 'prescription_required', 'rx_required',
    ]);

    const rows: CatalogueImportRow[] = lines.slice(1).map((line, index) => {
      const values = this.parseCsvLine(line);
      const name = (values[nameIndex] ?? '').trim();

      const tradeNameAr = arabicNameIndex === -1
        ? null
        : (values[arabicNameIndex] ?? '').trim() || null;

      const activeIngredients = ingredientIndex === -1
        ? []
        : (values[ingredientIndex] ?? '')
            .split(/[;|+]/)
            .map((item) => item.trim().toLowerCase())
            .filter(Boolean);

      const price = priceIndex === -1
        ? null
        : this.parseOptionalNumber(values[priceIndex]);

      const barcode = barcodeIndex === -1
        ? null
        : (values[barcodeIndex] ?? '').trim() || null;

      const requiresPrescription = prescriptionIndex === -1
        ? null
        : this.parseOptionalBoolean(values[prescriptionIndex]);

      if (!name) {
        return {
          rowNumber: index + 2,
          name: '',
          tradeNameAr,
          activeIngredients: [],
          price,
          barcode,
          requiresPrescription,
          parsedData: null,
          status: 'FLAGGED',
          error: 'Medicine name is empty.',
        };
      }

      const parsedData = this.nameParser.parse(name);

      return {
        rowNumber: index + 2,
        name,
        tradeNameAr,
        activeIngredients,
        price,
        barcode,
        requiresPrescription,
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

  private parseOptionalNumber(value?: string): number | null {
    const cleaned = (value ?? '').trim();
    if (!cleaned) return null;

    const parsed = Number(cleaned);
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
  }

  private parseOptionalBoolean(value?: string): boolean | null {
    const normalized = (value ?? '').trim().toLowerCase();

    if (['true', 'yes', '1', 'required'].includes(normalized)) return true;
    if (['false', 'no', '0', 'not_required'].includes(normalized)) return false;

    return null;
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
