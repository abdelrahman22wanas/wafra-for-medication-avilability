import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { DatasetImporter, type CatalogueImportReport } from './dataset-importer.js';
import { QualityReporter } from './quality-reporter.js';
import { PrescriptionManager, type PrescriptionMedicine } from './prescription-manager.js';
import { EquivalenceEngine, type MedicineRecord } from './equivalence-engine.js';
import { MedicineForm, EquivalenceOverrideAction } from '../../generated/prisma/enums.js';

@Injectable()
export class CatalogueService {
  private readonly importer = new DatasetImporter();
  private readonly qualityReporter = new QualityReporter();
  private readonly prescriptionManager = new PrescriptionManager();
  private readonly equivalenceEngine = new EquivalenceEngine();

  constructor(private readonly db: PrismaService) {}

  async importCsv(csvContent: string): Promise<CatalogueImportReport> {
    const report = this.importer.importCsv(csvContent);

    const result = await this.db.$transaction(async (tx) => {
      let parsedCount = 0;
      let flaggedCount = 0;

      for (const row of report.rows) {
        const parsed = row.parsedData;
        const product = await tx.product.create({
          data: {
            tradeName: row.name || `Unnamed row ${row.rowNumber}`,
            tradeNameAr: row.tradeNameAr,
            price: row.price,
            barcode: row.barcode,
            requiresPrescription: row.requiresPrescription,
            normalizedName: parsed?.normalizedName ?? row.name.trim().toLowerCase(),
            strength: parsed?.strength,
            form: (parsed?.form ?? 'OTHER') as MedicineForm,
            packSize: parsed?.packSize,
            parsed: row.status === 'PARSED',
          },
        });

        for (const ingredientName of row.activeIngredients ?? []) {
          const normalizedName = ingredientName.trim().toLowerCase();

          if (!normalizedName) continue;

          const ingredient = await tx.activeIngredient.upsert({
            where: { normalizedName },
            create: {
              name: ingredientName.trim(),
              normalizedName,
            },
            update: {},
          });

          await tx.productIngredient.create({
            data: {
              productId: product.id,
              activeIngredientId: ingredient.id,
            },
          });
        }

        await tx.catalogueChange.create({
          data: {
            productId: product.id,
            action: 'IMPORTED',
            after: {
              tradeName: product.tradeName,
              parsed: product.parsed,
              rowNumber: row.rowNumber,
            },
          },
        });

        if (row.status === 'PARSED') parsedCount++;
        else flaggedCount++;
      }

      const importRun = await tx.importRun.create({
        data: {
          totalRows: report.totalRows,
          parsedCount,
          flaggedCount,
          status: flaggedCount > 0 ? 'COMPLETED_WITH_ERRORS' : 'COMPLETED',
        },
      });

      return { parsedCount, flaggedCount, importRun };
    });

    return {
      ...report,
      parsedCount: result.parsedCount,
      flaggedCount: result.flaggedCount,
      importRunId: result.importRun.id,
    };
  }

  async getQualityReport() {
    const [totalMedicines, validMedicines, flaggedMedicines, flaggedRows] =
      await Promise.all([
        this.db.product.count(),
        this.db.product.count({ where: { parsed: true } }),
        this.db.product.count({ where: { parsed: false } }),
        this.db.product.findMany({
          where: { parsed: false },
          select: { id: true, tradeName: true },
          orderBy: { createdAt: 'desc' },
        }),
      ]);

    return {
      totalMedicines,
      validMedicines,
      flaggedMedicines,
      qualityPercentage: totalMedicines
        ? Number(((validMedicines / totalMedicines) * 100).toFixed(2))
        : 0,
      flaggedRows,
    };
  }

  getPrescriptionReport(medicines: PrescriptionMedicine[]) {
    return this.prescriptionManager.generateReport(medicines);
  }

  async updatePrescription(id: string, requiresPrescription: boolean | null) {
    const product = await this.db.product.findUnique({ where: { id } });
    if (!product) throw new NotFoundException('Medicine not found');

    return this.db.$transaction(async (tx) => {
      const updated = await tx.product.update({
        where: { id },
        data: { requiresPrescription },
      });

      await tx.catalogueChange.create({
        data: {
          productId: id,
          action: 'PRESCRIPTION_STATUS_UPDATED',
          before: { requiresPrescription: product.requiresPrescription },
          after: { requiresPrescription },
        },
      });

      return updated;
    });
  }

  getChanges(id: string) {
    return this.db.catalogueChange.findMany({
      where: { productId: id },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findAlternatives(productId: string) {
    const target = await this.db.product.findUnique({
      where: { id: productId },
      include: { ingredients: true },
    });

    if (!target) throw new NotFoundException('Medicine not found');
    if (!target.parsed) {
      throw new BadRequestException('Medicine must be parsed before finding alternatives');
    }

    const targetIngredients = target.ingredients
      .map((item) => item.activeIngredientId)
      .sort();

    if (!targetIngredients.length) {
      return {
        targetMedicine: target.tradeName,
        alternatives: [],
        medicalNotice: 'No active ingredients are recorded for this medicine. Ask a pharmacist.',
      };
    }

    const candidates = await this.db.product.findMany({
      where: { parsed: true, id: { not: productId } },
      include: { ingredients: true },
    });

    const overrides = await this.db.equivalenceOverride.findMany({
      where: {
        OR: [
          { targetProductId: productId },
          { productId: productId },
        ],
      },
    });

    const excludedIds = new Set(
      overrides
        .filter((item) => item.action === EquivalenceOverrideAction.EXCLUDE)
        .map((item) =>
          item.targetProductId === productId ? item.productId : item.targetProductId,
        ),
    );

    const confirmedIds = new Set(
      overrides
        .filter((item) => item.action === EquivalenceOverrideAction.CONFIRM)
        .map((item) =>
          item.targetProductId === productId ? item.productId : item.targetProductId,
        ),
    );

    const alternatives = candidates.filter((candidate) => {
      if (excludedIds.has(candidate.id)) return false;
      if (confirmedIds.has(candidate.id)) return true;
      if (candidate.strength !== target.strength || candidate.form !== target.form) return false;

      const candidateIngredients = candidate.ingredients
        .map((item) => item.activeIngredientId)
        .sort();

      return (
        candidateIngredients.length === targetIngredients.length &&
        candidateIngredients.every((id, index) => id === targetIngredients[index])
      );
    });

    return {
      targetMedicine: target.tradeName,
      alternatives: alternatives.map((item) => ({
        id: item.id,
        name: item.tradeName,
        strength: item.strength,
        form: item.form,
        stockAvailability: null,
      })),
      stockAvailabilityNote: 'Live pharmacy stock integration is pending the Stock module.',
      medicalNotice: 'These are potential equivalents, not an automatic substitution. Confirm with a pharmacist before switching.',
    };
  }

  async setEquivalenceOverride(
    productId: string,
    targetProductId: string,
    action: 'CONFIRM' | 'EXCLUDE',
    reason?: string,
  ) {
    if (productId === targetProductId) {
      throw new BadRequestException('A medicine cannot be equivalent to itself');
    }

    const [product, target] = await Promise.all([
      this.db.product.findUnique({ where: { id: productId } }),
      this.db.product.findUnique({ where: { id: targetProductId } }),
    ]);

    if (!product || !target) throw new NotFoundException('Medicine not found');

    return this.db.equivalenceOverride.upsert({
      where: {
        productId_targetProductId: { productId, targetProductId },
      },
      create: {
        productId,
        targetProductId,
        action: action as EquivalenceOverrideAction,
        reason,
      },
      update: {
        action: action as EquivalenceOverrideAction,
        reason,
      },
    });
  }

  async queryIndex() {
    return this.db.product.findMany({
      where: { parsed: true },
      include: {
        ingredients: {
          include: { activeIngredient: true },
        },
      },
      orderBy: { normalizedName: 'asc' },
    });
  }

  async getProduct(id: string) {
    const product = await this.db.product.findUnique({
      where: { id },
      include: {
        ingredients: {
          include: { activeIngredient: true },
        },
      },
    });

    if (!product) {
      throw new NotFoundException('Medicine not found');
    }

    return product;
  }

  async findByBarcode(barcode: string) {
    const normalizedBarcode = barcode.trim();

    if (!normalizedBarcode) {
      throw new BadRequestException('Barcode is required');
    }

    return this.db.product.findUnique({
      where: { barcode: normalizedBarcode },
      include: {
        ingredients: {
          include: { activeIngredient: true },
        },
      },
    });
  }
  findEquivalent(target: MedicineRecord, medicines: MedicineRecord[]) {
    return this.equivalenceEngine.findEquivalent(target, medicines);
  }
}
