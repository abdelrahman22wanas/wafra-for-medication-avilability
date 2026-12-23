/**
 * Browser-side API client. Calls /api/... on the same origin (Next rewrites it to the Nest API),
 * so the httpOnly session cookie is sent automatically.
 */
export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public data: Record<string, unknown> = {},
  ) {
    super(message);
  }
}

type Options = {
  method?: string;
  body?: unknown;
  form?: FormData;
  signal?: AbortSignal;
  /** Send the anonymous device ID. Needed by search history, barcode links and reports (NFR4). */
  device?: boolean;
};

let memoryDeviceId: string | undefined;

/** Random ID kept on this phone. It is never tied to the phone number. */
function deviceId(): string {
  try {
    const saved = localStorage.getItem("wafra-device-id");
    if (saved) return saved;
    const id = crypto.randomUUID();
    localStorage.setItem("wafra-device-id", id);
    return id;
  } catch {
    // Storage is blocked: keep one ID until the page is closed.
    return (memoryDeviceId ??= crypto.randomUUID());
  }
}

export async function api<T = unknown>(path: string, opts: Options = {}): Promise<T> {
  const res = await fetch(`/api${path}`, {
    method: opts.method ?? (opts.body || opts.form ? "POST" : "GET"),
    credentials: "same-origin",
    headers: {
      ...(opts.body !== undefined ? { "Content-Type": "application/json" } : {}),
      ...(opts.device ? { "x-device-id": deviceId() } : {}),
    },
    body: opts.form ?? (opts.body !== undefined ? JSON.stringify(opts.body) : undefined),
    signal: opts.signal,
  });
  const text = await res.text();
  const data = text ? safeJson(text) : null;
  if (!res.ok) {
    const d = (data ?? {}) as Record<string, unknown>;
    // Nest wraps our { code, message } objects as the response body.
    throw new ApiError(
      res.status,
      String(d.code ?? (res.status === 401 ? "NOT_SIGNED_IN" : "ERROR")),
      String(d.message ?? res.statusText),
      d,
    );
  }
  return data as T;
}

function safeJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return { message: text };
  }
}

/** True when the browser knows it has no connection, so screens can say "you're offline" instead of a generic error. */
export const isOffline = () => typeof navigator !== "undefined" && !navigator.onLine;

export type Role = "PATIENT" | "PHARMACIST" | "ADMIN";
export type PharmacyStatus = "PENDING" | "APPROVED" | "REJECTED" | "SUSPENDED";

export type Me =
  | {
      kind: "user";
      id: string;
      phone: string;
      /** Both are null until the person fills them in after the first sign-in. */
      name: string | null;
      username: string | null;
      role: Exclude<Role, "ADMIN"> | null;
      preferences: { language: "ar" | "en"; theme: "light" | "dark" | "system" };
      pharmacy: { id: string; name: string; status: PharmacyStatus } | null;
    }
  | { kind: "admin"; id: string; role: "ADMIN"; email: string; name: string };

/** A path on this site, or null. Never follow a link out of it after signing in. */
export const insidePath = (path: string | null) => (path && /^\/(?![/\\])/.test(path) ? path : null);

/** Where each role lands after signing in. */
export function homeFor(role: Role | null): string {
  if (role === "PATIENT") return "/app";
  if (role === "PHARMACIST") return "/pharmacy";
  if (role === "ADMIN") return "/admin/approvals";
  return "/role";
}
