import { describe, expect, it, vi } from 'vitest';
import { SearchEngine } from './search-engine.js';
import { ResultCache } from './result-cache.js';

const med = (id: string, nameEn: string) => ({
  id, nameAr: nameEn, nameEn, strength: null, form: null, packSize: null,
  activeIngredients: [], prescriptionRequired: false,
});

function make() {
  const catalogue: any = { queryIndex: vi.fn(async () => [med('1', 'Panadol'), med('2', 'Cataflam')]) };
  const stock: any = {
    getSummary: vi.fn(async (id: string) => ({ inStockCount: id === '1' ? 2 : 0, needsCheckCount: 0 })),
    hasOpenPharmacyInStock: vi.fn(async () => true),
  };
  return { engine: new SearchEngine(catalogue, stock), catalogue };
}

describe('SearchEngine', () => {
  it('filters to in-stock only', async () => {
    const { engine } = make();
    const r = await engine.search({ q: 'panadol', inStock: true });
    expect(r.map((x) => x.id)).toEqual(['1']);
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
