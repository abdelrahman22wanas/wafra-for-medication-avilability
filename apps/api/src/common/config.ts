/** Typed access to environment variables. Read once, fail loudly in production. */
export const config = {
  get isProduction() {
    return process.env.NODE_ENV === 'production';
  },
  get jwtSecret() {
    const secret = process.env.JWT_SECRET;
    if (secret && secret.length >= 32) return secret;
    if (this.isProduction) {
      throw new Error('JWT_SECRET must be set (32+ characters) in production');
    }
    return 'dev-only-secret-change-me-dev-only-secret';
  },
  /**
   * "dev" logs the code and returns it in the response; anything else would call a real SMS gateway.
   * In production "dev" must be asked for by name: it lets anyone sign in with any phone number.
   */
  get smsMode() {
    return process.env.SMS_MODE || (this.isProduction ? 'unset' : 'dev');
  },
  /** Lets other members call protected routes before signing in, with an `x-dev-user` header. Never in production. */
  get devAuth() {
    return !this.isProduction && process.env.DEV_AUTH === 'true';
  },
  /** Another origin allowed to call the API from a browser. Once deployed, the web app is on the same origin and needs none. */
  get webOrigin() {
    return process.env.WEB_ORIGIN || (this.isProduction ? false : 'http://localhost:3000');
  },
};

export const SESSION_COOKIE = 'wafra_session';
