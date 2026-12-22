/** Reliability of a stock record for M4's ranker: 0.5 without reports, never below 0.25. */
export class ReliabilityCalculator {
  static getReliabilityInput(activeReports: number): number {
    return Math.max(0.25, 0.5 - Math.max(0, activeReports) * 0.05);
  }
  static needsCheck(activeReports: number): boolean {
    return activeReports > 0;
  }
}
