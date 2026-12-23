export type AvailabilityStatus = 'IN_STOCK' | 'LOW' | 'OUT';

export interface AvailabilityRecord {
  pharmacyId: string;
  productId: string;
  status: AvailabilityStatus;
  confirmedAt: Date;
  distanceKm?: number | null;
  isOpenNow?: boolean;
  reliability?: number;
  needsCheck?: boolean;
}

export interface RankedAvailability extends AvailabilityRecord {
  freshness: 'FRESH' | 'UNCONFIRMED';
  confidence: number;
  rankScore: number;
}

const DAY_MS = 24 * 60 * 60 * 1000;

/** Aggregates stock confidence without hiding stale or flagged records. */
export class ConfidenceEvaluator {
  evaluate(record: AvailabilityRecord, now = new Date()): Pick<RankedAvailability, 'freshness' | 'confidence'> {
    const ageMs = Math.max(0, now.getTime() - record.confirmedAt.getTime());
    const freshness = ageMs > DAY_MS ? 'UNCONFIRMED' : 'FRESH';
    const freshnessFactor = freshness === 'FRESH' ? 1 : 0.5;
    const reliability = clamp(record.reliability ?? 0.5, 0.25, 1);
    const confidence = Number((reliability * freshnessFactor * (record.needsCheck ? 0.5 : 1)).toFixed(3));
    return { freshness, confidence };
  }
}

/** Ranking is intentionally independent of order/payment state. */
export class PharmacyRanker {
  rank(records: AvailabilityRecord[], now = new Date()): RankedAvailability[] {
    const evaluator = new ConfidenceEvaluator();
    return records
      .map((record) => {
        const confidence = evaluator.evaluate(record, now);
        // Three groups: available and confirmed in the last day, available but unconfirmed, then out of stock.
        const group = record.status === 'OUT' ? 0 : confidence.freshness === 'FRESH' ? 400 : 200;
        const inStockScore = record.status === 'IN_STOCK' ? 100 : 0;
        const distanceScore = record.distanceKm == null ? 0 : 1 / (1 + Math.max(0, record.distanceKm));
        const freshnessScore = DAY_MS / (DAY_MS + Math.max(0, now.getTime() - record.confirmedAt.getTime()));
        const openScore = record.isOpenNow ? 1 : 0;
        const reliabilityScore = clamp(record.reliability ?? 0.5, 0.25, 1);
        // Inside a group, "in stock" is above "low". The other signals add at most 4 points, so they only order equals.
        const rankScore = group + inStockScore + freshnessScore + openScore + reliabilityScore + distanceScore;
        return { ...record, ...confidence, rankScore };
      })
      .sort((a, b) => b.rankScore - a.rankScore || a.pharmacyId.localeCompare(b.pharmacyId));
  }

  summary(records: AvailabilityRecord[]) {
    const inStock = records.filter((record) => record.status === 'IN_STOCK');
    const needsCheck = inStock.filter((record) => record.needsCheck).length;
    return { inStock: inStock.length, needsCheck, total: records.length };
  }
}

export interface AvailabilityResult {
  /** Every pharmacy that has a record for the medicine, best first. Stale and needs-check records stay in. */
  pharmacies: RankedAvailability[];
  summary: { inStock: number; needsCheck: number; total: number };
}

/**
 * PM2 S8 AvailabilityAggregator: turns the stock records of one medicine into the ranked list
 * and the summary ("In stock at 3 pharmacies (1 needs check)") that the search screens show.
 */
export class AvailabilityAggregator {
  constructor(private readonly ranker = new PharmacyRanker()) {}

  aggregate(records: AvailabilityRecord[], now = new Date()): AvailabilityResult {
    return { pharmacies: this.ranker.rank(records, now), summary: this.ranker.summary(records) };
  }
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, Number.isFinite(value) ? value : min));
}
