import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';

export const ADMIN_MAX_TRIES = 5;
export const ADMIN_LOCK_MINUTES = 15;

/**
 * Brute-force brake for the admin form: 5 tries, then that email waits 15 minutes.
 * Kept in the database because the API runs as several short-lived copies that do not share memory.
 */
@Injectable()
export class AdminLoginLimiter {
  constructor(private readonly db: PrismaService) {}

  /**
   * Counts the try before the password is checked, in one statement, so parallel guesses cannot share a try.
   * Emails without an account count too: a different answer would tell which emails exist.
   */
  async claim(email: string) {
    await this.db.adminLoginTry.deleteMany({ where: { expiresAt: { lte: new Date() } } });
    const expiresAt = new Date(Date.now() + ADMIN_LOCK_MINUTES * 60 * 1000);
    const [row] = await this.db.$queryRaw<{ tries: number }[]>`
      INSERT INTO "AdminLoginTry" ("email", "tries", "expiresAt") VALUES (${email}, 1, ${expiresAt})
      ON CONFLICT ("email") DO UPDATE SET
        "tries" = "AdminLoginTry"."tries" + 1,
        "expiresAt" = CASE WHEN "AdminLoginTry"."tries" < ${ADMIN_MAX_TRIES}
          THEN EXCLUDED."expiresAt" ELSE "AdminLoginTry"."expiresAt" END
      RETURNING "tries"`;
    if (row.tries > ADMIN_MAX_TRIES) {
      throw new HttpException(
        { code: 'TOO_MANY_TRIES', message: `Too many tries. Wait ${ADMIN_LOCK_MINUTES} minutes.` },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
  }

  /** The right password clears the count. */
  async clear(email: string) {
    await this.db.adminLoginTry.deleteMany({ where: { email } });
  }
}
