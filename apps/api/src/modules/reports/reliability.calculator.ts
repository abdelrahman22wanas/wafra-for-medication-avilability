/** Reliability starts at 0.5 and cannot fall below 0.25. */
export class ReliabilityCalculator {
  static calculate(activeReports: number): number {
    return Math.max(0.25, 0.5 - Math.max(0, activeReports) * 0.05);
  }
  static needsCheck(activeReports: number): boolean { return activeReports > 0; }
  static getReliabilityInput(activeReports: number): number { return activeReports; }
}
