import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { Me } from "./api";

/** Server-side call to the Nest API, forwarding the user's cookies. Returns null on 401/403/404. */
export async function serverApi<T>(path: string): Promise<T | null> {
  const API_URL = (process.env.API_URL ?? "http://localhost:4000").replace(/\/$/, "");
  const cookieHeader = (await cookies()).toString();
  const res = await fetch(`${API_URL}/api${path}`, {
    headers: { cookie: cookieHeader },
    cache: "no-store",
  });
  if ([401, 403, 404].includes(res.status)) return null;
  if (!res.ok) throw new Error(`API ${path} failed with ${res.status}`);
  return (await res.json()) as T;
}

/** Patient and pharmacy pages need a name first. Accounts made before names existed are asked once. */
export async function requireProfile() {
  const me = await serverApi<Me>("/me");
  if (me?.kind === "user" && !me.username) redirect("/profile");
}
