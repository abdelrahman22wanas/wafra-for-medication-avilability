import { describe, expect, it, vi } from 'vitest';
import { BarcodeResolver } from './barcode-resolver.js';

describe('BarcodeResolver', () => {
  const catalogue: any = { findByBarcode: vi.fn(async () => null), getProduct: vi.fn(async () => ({ id: 'p1' })) };
  const repo: any = { findBarcodeLink: vi.fn(async () => null), createBarcodeLink: vi.fn(async () => ({})) };
  const r = new BarcodeResolver(catalogue, repo);

  it('never guesses an unknown barcode', async () => {
    expect(await r.resolve('6221234567890')).toEqual({ status: 'UNKNOWN', code: '6221234567890' });
  });
  it('links an unknown barcode to a chosen medicine', async () => {
    await r.link('6221234567890', 'p1', 'device-1234');
    expect(repo.createBarcodeLink).toHaveBeenCalledWith('6221234567890', 'p1', 'device-1234');
  });
});
