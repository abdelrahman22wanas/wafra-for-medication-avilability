import { NameParser, type ParsedMedicineName } from './name-parser.js';

export interface CatalogueImportRow {
  rowNumber: number;
  name: string;
  tradeNameAr: string | null;
  activeIngredients: string[];
  price: number | null;
  barcode: string | null;
  manufacturer: string | null;
  requiresPrescription: boolean | null;
  parsedData: ParsedMedicineName | null;
  status: 'PARSED' | 'FLAGGED';
  error?: string;
}

export interface CatalogueImportReport {
  totalRows: number;
  parsedCount: number;
  flaggedCount: number;
  rows: CatalogueImportRow[];
}

const COLUMNS = {
  name: ['name', 'medicine_name', 'product_name', 'medicine', 'trade_name'],
  nameAr: ['trade_name_ar', 'name_ar', 'arabic_name', 'medicine_name_ar'],
  ingredients: ['active_ingredient', 'active_ingredients', 'ingredient', 'ingredients', 'generic_name'],
  price: ['price', 'unit_price'],
  barcode: ['barcode', 'gtin', 'ean'],
  manufacturer: ['manufacturer', 'company', 'producer'],
  prescription: ['requires_prescription', 'prescription_required', 'rx_required'],
};

/** DatasetImporter from PM2 S4: reads a CSV file. IndexBuilder saves what it finds. */
export class DatasetImporter {
  constructor(private readonly nameParser = new NameParser()) {}

  importCsv(csvContent: string): CatalogueImportReport {
    const lines = this.parseCsv(csvContent.replace(/^\uFEFF/, ''));
    if (lines.length < 2) throw new Error('CSV file must contain a header and at least one row.');

    const headers = lines[0].cells.map((header) => header.trim().toLowerCase());
    const column = (aliases: string[]) => headers.findIndex((header) => aliases.includes(header));
    const at = Object.fromEntries(Object.entries(COLUMNS).map(([key, aliases]) => [key, column(aliases)])) as Record<keyof typeof COLUMNS, number>;
    if (at.name === -1) throw new Error('CSV must contain a name, medicine_name, product_name or medicine column.');

    const rows = lines.slice(1).map(({ rowNumber, cells }): CatalogueImportRow => {
      const cell = (key: keyof typeof COLUMNS) => (cells[at[key]] ?? '').trim();
      const name = cell('name');
      const parsedData = name ? this.nameParser.parse(name) : null;
      return {
        rowNumber,
        name,
        tradeNameAr: cell('nameAr') || null,
        activeIngredients: name ? cell('ingredients').split(/[;|+]/).map((item) => item.trim().toLowerCase()).filter(Boolean) : [],
        price: this.parseOptionalNumber(cell('price')),
        barcode: cell('barcode') || null,
        manufacturer: cell('manufacturer') || null,
        requiresPrescription: this.parseOptionalBoolean(cell('prescription')),
        parsedData,
        status: parsedData?.parsed ? 'PARSED' : 'FLAGGED',
        error: !name ? 'Medicine name is empty.' : parsedData?.parsed ? undefined : 'Could not detect both strength and medicine form.',
      };
    });

    const parsedCount = rows.filter((row) => row.status === 'PARSED').length;
    return { totalRows: rows.length, parsedCount, flaggedCount: rows.length - parsedCount, rows };
  }

  private parseOptionalNumber(value: string): number | null {
    const parsed = Number(value);
    return value && Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
  }

  private parseOptionalBoolean(value: string): boolean | null {
    const normalized = value.toLowerCase();
    if (['true', 'yes', '1', 'required'].includes(normalized)) return true;
    if (['false', 'no', '0', 'not_required'].includes(normalized)) return false;
    return null;
  }

  /** Reads the whole text at once, because a quoted cell can hold a line break. Empty lines are left out. */
  private parseCsv(text: string): { rowNumber: number; cells: string[] }[] {
    const rows: { rowNumber: number; cells: string[] }[] = [];
    let cells: string[] = [];
    let current = '';
    let quoted = false;
    let line = 1;
    let startedAt = 1;

    const endRow = () => {
      cells.push(current);
      if (cells.some((c) => c.trim())) rows.push({ rowNumber: startedAt, cells });
      cells = [];
      current = '';
    };

    for (let i = 0; i < text.length; i++) {
      const char = text[i];
      if (char === '\n') line++;
      if (char === '"') {
        if (quoted && text[i + 1] === '"') current += text[++i];
        else quoted = !quoted;
      } else if (char === ',' && !quoted) {
        cells.push(current);
        current = '';
      } else if (char === '\n' && !quoted) {
        endRow();
        startedAt = line;
      } else if (char !== '\r' || quoted) {
        current += char;
      }
    }
    if (quoted) throw new Error('A quotation mark in the CSV file is never closed.');
    endRow();
    return rows;
  }
}
