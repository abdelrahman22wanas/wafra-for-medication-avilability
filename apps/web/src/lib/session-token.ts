import type { Role } from "./api";

export const SESSION_COOKIE = "wafra_session";

export interface SessionClaims {
  sub: string;
  kind: "user" | "admin";
  role: Role | null;
  exp?: number;
}

/**
 * Reads the claims in the session JWT without checking the signature.
 * Used only to pick a redirect; the API checks the signature on every request.
 */
export function readClaims(token: string | undefined): SessionClaims | null {
  if (!token) return null;
  const part = token.split(".")[1];
  if (!part) return null;
  try {
    const json = atob(part.replace(/-/g, "+").replace(/_/g, "/"));
    const claims = JSON.parse(json) as SessionClaims;
    if (claims.exp && claims.exp * 1000 < Date.now()) return null;
    return claims;
  } catch {
    return null;
  }
}
