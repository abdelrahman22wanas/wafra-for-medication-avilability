import { describe, expect, it } from 'vitest';
import { normalizeQuery } from './query-normalizer.js';

describe('QueryNormalizer', () => {
  it('removes Arabic diacritics and tatweel', () => {
    expect(normalizeQuery('بَنَادُول')).toBe('بنادول');
    expect(normalizeQuery('بـنـادول')).toBe('بنادول');
  });
  it('unifies alef forms', () => {
    expect(normalizeQuery('أموكسيسيلين')).toBe(normalizeQuery('اموكسيسيلين'));
    expect(normalizeQuery('إيبوبروفين')).toBe('ايبوبروفين');
  });
  it('unifies ya and alef maqsura', () => {
    expect(normalizeQuery('مستشفى')).toBe('مستشفي');
  });
  it('converts Arabic-Indic digits', () => {
    expect(normalizeQuery('بنادول ٥٠٠ مجم')).toBe('بنادول 500 مجم');
  });
  it('lowercases Latin and collapses spaces', () => {
    expect(normalizeQuery('  PANADOL   Extra ')).toBe('panadol extra');
  });
  it('handles empty input', () => {
    expect(normalizeQuery('')).toBe('');
  });
});
