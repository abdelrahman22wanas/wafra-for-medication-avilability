import { profileBody } from './profile.js';

const name = (v: string) => profileBody.safeParse({ name: v, username: 'mona' });
const username = (v: string) => profileBody.safeParse({ name: 'Mona Adel', username: v });

describe('profile', () => {
  it('tidies the name and lowercases the username', () => {
    expect(profileBody.parse({ name: '  Mona   Adel ', username: ' Mona.Adel_1 ' })).toEqual({ name: 'Mona Adel', username: 'mona.adel_1' });
  });

  it.each(['منى عادل', 'مُنى', "Anne-Marie O'Neil", 'Dr. José'])('accepts the name %s', (v) => {
    expect(name(v).success).toBe(true);
  });

  it.each(['', ' ', 'M', '12345', '<b>Mona</b>', 'a'.repeat(61)])('rejects the name "%s"', (v) => {
    expect(name(v).success).toBe(false);
  });

  it.each(['', 'ab', '1mona', 'mona adel', 'منى', 'mona@x', 'a'.repeat(21)])('rejects the username "%s"', (v) => {
    expect(username(v).success).toBe(false);
  });
});
