import { describe, expect, it, vi } from 'vitest';
import { SearchEngine } from './search-engine.js';
import { ResultCache } from './result-cache.js';

const med = (id: string, nameEn: string) => ({
  id, nameAr: nameEn, nameEn, strength: null, form: null, packSize: null,
  activeIngredients: [], prescriptionRequired: false,
});

function make() {
  const catalogue: any = { queryIndex: vi.fn(async (_q: string, _limit: number, among?: string[]) => [med('1', 'Panadol'), med('2', 'Cataflam')].filter((m) => !among || among.includes(m.id))) };
  const stock: any = {
    // Two pharmacies have medicine 1; one of them is open.
    countPharmaciesInStock: vi.fn(async (f: { openNow?: boolean }) => new Map([['1', { inStockCount: f.openNow ? 1 : 2, needsCheckCount: 0 }]])),
  };
  return { engine: new SearchEngine(catalogue, stock), catalogue, stock };
}

describe('SearchEngine', () => {
  const counts = (r: { id: string; availability: { inStockCount: number } }[]) => r.map((x) => [x.id, x.availability.inStockCount]);

  it('shows every match, with how many pharmacies have it', async () => {
    expect(counts(await make().engine.search({ q: 'panadol' }))).toEqual([['1', 2], ['2', 0]]);
  });
  it('searches only medicines in stock when the filter is on', async () => {
    const { engine, catalogue } = make();
    expect(counts(await engine.search({ q: 'panadol', inStock: true }))).toEqual([['1', 2]]);
    expect(catalogue.queryIndex).toHaveBeenCalledWith('panadol', 20, ['1']);
  });
  it('counts only open pharmacies for "open now", with or without "in stock"', async () => {
    const { engine } = make();
    expect(counts(await engine.search({ q: 'panadol', openNow: true }))).toEqual([['1', 1]]);
    expect(counts(await engine.search({ q: 'panadol', inStock: true, openNow: true }))).toEqual([['1', 1]]);
  });
  it('finds nothing when no pharmacy has stock', async () => {
    const { engine, stock, catalogue } = make();
    stock.countPharmaciesInStock.mockResolvedValue(new Map());
    expect(await engine.search({ q: 'panadol', inStock: true })).toEqual([]);
    expect(catalogue.queryIndex).not.toHaveBeenCalled();
  });
  it('serves a repeated search from the 60 s cache', async () => {
    const { engine, catalogue } = make();
    await engine.search({ q: 'بنادول' });
    await engine.search({ q: 'بَنادول' }); // same after normalisation
    expect(catalogue.queryIndex).toHaveBeenCalledTimes(1);
  });
  it('returns nothing for an empty query', async () => {
    expect(await make().engine.search({ q: '  ' })).toEqual([]);
  });
});

describe('ResultCache', () => {
  it('expires entries after the TTL', () => {
    vi.useFakeTimers();
    const c = new ResultCache<number>(60_000);
    c.set('a', 1);
    vi.advanceTimersByTime(61_000);
    expect(c.get('a')).toBeUndefined();
    vi.useRealTimers();
  });
});
