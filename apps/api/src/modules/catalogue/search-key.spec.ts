import { searchKey } from './search-key.js';

describe('searchKey', () => {
  it.each([
    ['Augmentin 1 GM', 'augmentin 1g'],
    ['Brufen 400 mg', 'BRUFEN 400MG'],
    ['20 F.C. Tabs', '20 f.c.tabs'],
    ['بنادول', 'بانادول'],
    ['٥٠٠ مجم', '500مجم'],
  ])('gives %s and %s the same key', (a, b) => expect(searchKey(a)).toBe(searchKey(b)));

  it('keeps decimals apart from whole numbers', () => {
    expect(searchKey('0.5%')).toBe('0.5%');
    expect(searchKey('2.5 mg')).not.toBe(searchKey('25 mg'));
  });
  it('does not change a key it already made', () => {
    const key = searchKey('Panadol Advance 500 MG 48 Tablets بانادول');
    expect(searchKey(key)).toBe(key);
  });
});
