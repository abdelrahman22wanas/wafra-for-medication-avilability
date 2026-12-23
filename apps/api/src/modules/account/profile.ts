import { z } from 'zod';

/** A person's name in any script, and a username that is unique whatever its letter case. */
export const profileBody = z.object({
  name: z
    .string()
    .transform((v) => v.trim().replace(/\s+/g, ' '))
    .pipe(z.string().min(2).max(60).regex(/^[\p{L}\p{M}][\p{L}\p{M} .'’-]*$/u, 'Use letters only.')),
  username: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z][a-z0-9_.]{2,19}$/, 'Use 3 to 20 English letters, numbers, dots or underscores, starting with a letter.'),
});
export type Profile = z.infer<typeof profileBody>;
