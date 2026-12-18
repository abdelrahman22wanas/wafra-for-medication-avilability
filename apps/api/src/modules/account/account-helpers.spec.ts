import { hashPassword, verifyPassword } from './password.js';
import { maskPhone, normalizeEgyptPhone } from './phone.js';

describe('normalizeEgyptPhone', () => {
  it.each([
    ['01012345678', '+201012345678'],
    ['+20 101 234 5678', '+201012345678'],
    ['00201112345678', '+201112345678'],
    ['012-1234-5678', '+201212345678'],
    ['٠١٥١٢٣٤٥٦٧٨', '+201512345678'],
  ])('%s → %s', (input, expected) => {
    expect(normalizeEgyptPhone(input)).toBe(expected);
  });

  it.each(['0101234567', '01312345678', '+441012345678', 'abc', ''])('rejects %s', (input) => {
    expect(normalizeEgyptPhone(input)).toBeNull();
  });

  it('masks the middle digits', () => {
    expect(maskPhone('+201012345678')).toBe('+20 10 •••• 5678');
  });
});

describe('password hashing', () => {
  it('verifies the right password and rejects others', async () => {
    const stored = await hashPassword('correct horse');
    expect(stored.startsWith('scrypt$')).toBe(true);
    expect(await verifyPassword('correct horse', stored)).toBe(true);
    expect(await verifyPassword('wrong', stored)).toBe(false);
    expect(await verifyPassword('x', 'garbage')).toBe(false);
  });
});
