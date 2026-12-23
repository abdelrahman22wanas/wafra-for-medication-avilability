import { licenseNumberField } from './license-number.js';

describe('licenseNumberField', () => {
  it.each([
    ['589', '589'],
    [' 7 ', '7'],
    ['0589', '589'],
    ['٥٨٩', '589'],
    ['ph-alm-0042', 'PH-ALM-0042'],
  ])('reads %j as %j', (input, expected) => {
    expect(licenseNumberField.parse(input)).toBe(expected);
  });

  it.each(['', '   ', '---', '58 9', 'رقم', '1'.repeat(31)])('refuses %j', (input) => {
    expect(licenseNumberField.safeParse(input).success).toBe(false);
  });
});
