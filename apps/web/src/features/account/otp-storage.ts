/** Keeps the code timing (and the dev demo code) between /login and /verify, in this tab only. */
const KEY = "wafra:otp";

export interface StoredOtp {
  phone: string;
  expiresAt: string;
  resendAt: string;
  devCode?: string;
}

export function rememberCode(
  phone: string,
  res: { expiresAt: string; resendAfterSeconds: number; devCode?: string },
) {
  const value: StoredOtp = {
    phone,
    expiresAt: res.expiresAt,
    resendAt: new Date(Date.now() + res.resendAfterSeconds * 1000).toISOString(),
    devCode: res.devCode,
  };
  sessionStorage.setItem(KEY, JSON.stringify(value));
  return value;
}

export function readCode(): StoredOtp | null {
  try {
    return JSON.parse(sessionStorage.getItem(KEY) ?? "null") as StoredOtp | null;
  } catch {
    return null;
  }
}

export function forgetCode() {
  sessionStorage.removeItem(KEY);
}
