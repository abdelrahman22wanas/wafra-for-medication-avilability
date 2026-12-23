"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { Button, Icon, Notice } from "@/components/ui";
import { api, ApiError, homeFor, insidePath, isOffline, type Me, type Role } from "@/lib/api";
import { applyPreferences } from "@/lib/preferences";
import { forgetCode, readCode, rememberCode, type StoredOtp } from "./otp-storage";
import { accountTypeOf } from "./role-choice";

const LENGTH = 6;
const DEAD_ENDS = ["CODE_EXPIRED", "CODE_BLOCKED", "NO_ACTIVE_CODE"];

function useNow() {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  return now;
}

const mmss = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
};

export function VerifyForm() {
  const t = useTranslations("verify");
  const tr = useTranslations("role");
  const tc = useTranslations("common");
  const locale = useLocale();
  const router = useRouter();
  const params = useSearchParams();
  const phone = params.get("phone") ?? "";
  const next = params.get("next");
  const as = params.get("as");
  const inside = insidePath(next);
  const loginHref = `/login?${new URLSearchParams({ ...(as && { as }), ...(next && { next }) })}`;
  const now = useNow();

  const [otp, setOtp] = useState<StoredOtp | null>(null);
  const [digits, setDigits] = useState<string[]>(Array(LENGTH).fill(""));
  const [error, setError] = useState<{ code: string; attemptsLeft?: number } | null>(null);
  const [loading, setLoading] = useState(false);
  /** The account type this number already has, when the person chose the other one. */
  const [other, setOther] = useState<Role | null>(null);
  const [resending, setResending] = useState(false);
  const inputs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    const stored = readCode();
    if (!phone) router.replace("/login");
    // eslint-disable-next-line react-hooks/set-state-in-effect -- sessionStorage is only readable after mount
    else setOtp(stored && stored.phone === phone ? stored : null);
    inputs.current[0]?.focus();
  }, [phone, router]);

  const expiresIn = otp ? new Date(otp.expiresAt).getTime() - now : 0;
  const resendIn = otp ? new Date(otp.resendAt).getTime() - now : 0;
  const expired = !!otp && expiresIn <= 0;
  const deadEnd = expired || (error && DEAD_ENDS.includes(error.code));
  const code = digits.join("");

  // Kept in a ref too, so fast typing or SMS autofill never reads a stale render.
  const current = useRef<string[]>(Array(LENGTH).fill(""));
  const update = (next: string[]) => {
    current.current = next;
    setDigits(next);
  };

  function setDigit(i: number, value: string) {
    const clean = value.replace(/\D/g, "");
    const next = [...current.current];
    if (clean.length > 1) {
      // Paste or SMS autofill: spread the digits from this box on.
      clean.slice(0, LENGTH - i).split("").forEach((d, k) => (next[i + k] = d));
    } else {
      next[i] = clean;
    }
    update(next);
    setError(null);
    if (clean) inputs.current[Math.min(i + clean.length, LENGTH - 1)]?.focus();
    if (clean && next.every(Boolean)) void submit(next.join(""));
  }

  async function submit(value = code) {
    if (value.length !== LENGTH || loading) return;
    setLoading(true);
    setError(null);
    try {
      const res = await api<{ needsRole: boolean; user: { role: Role | null } }>("/auth/otp/verify", {
        body: { phone, code: value },
      });
      forgetCode();
      // A new account keeps the language the person signed up in.
      if (res.needsRole) await api("/me/preferences", { method: "PUT", body: { language: locale } }).catch(() => null);
      const chosen = accountTypeOf(as);
      let role = res.user.role;
      if (res.needsRole && chosen) {
        const saved = await api<{ user: { role: Role } }>("/auth/role", { body: { role: chosen } }).catch(() => null);
        role = saved?.user.role ?? null; // not saved: /role asks again
      } else if (chosen && role !== chosen) {
        setOther(role);
        setLoading(false);
        return;
      }
      await enter(role);
    } catch (err) {
      const e = err instanceof ApiError ? err : null;
      setError({ code: e?.code ?? (isOffline() ? "OFFLINE" : "ERROR"), attemptsLeft: e?.data.attemptsLeft as number | undefined });
      update(Array(LENGTH).fill(""));
      inputs.current[0]?.focus();
      setLoading(false);
    }
  }

  async function enter(role: Role | null) {
    // Applying the language refreshes the page, and /verify sends signed-in people on. So this comes last.
    const me = await api<Me>("/me").catch(() => null);
    if (me?.kind === "user") await applyPreferences(me.preferences).catch(() => null);
    const to = inside ?? homeFor(role);
    if (!role) router.replace(`/role${as ? `?as=${as}` : ""}`);
    else if (me?.kind === "user" && !me.username) router.replace(`/profile?next=${encodeURIComponent(to)}`);
    else router.replace(to);
    router.refresh();
  }

  async function switchNumber() {
    setResending(true);
    await api("/auth/logout", { method: "POST" }).catch(() => null);
    router.replace(loginHref);
    router.refresh();
  }

  async function resend() {
    setResending(true);
    setError(null);
    try {
      const res = await api<{ expiresAt: string; resendAfterSeconds: number; devCode?: string }>("/auth/otp/request", {
        body: { phone },
      });
      setOtp(rememberCode(phone, res));
      update(Array(LENGTH).fill(""));
      inputs.current[0]?.focus();
    } catch (err) {
      setError({ code: err instanceof ApiError ? err.code : isOffline() ? "OFFLINE" : "ERROR" });
    } finally {
      setResending(false);
    }
  }

  const errorText = error
    ? t.has(`errors.${error.code}`)
      ? t(`errors.${error.code}` as "errors.WRONG_CODE")
      : error.code === "OFFLINE"
        ? tc("offline")
        : tc("error")
    : null;

  if (other) {
    const type = other === "PHARMACIST" ? "pharmacist" : "patient";
    return (
      <div className="flex flex-col gap-3" role="status">
        <h1 className="type-title">{tr(`has_${type}`)}</h1>
        <p className="mb-5 text-base text-text-2">{tr("oneType")}</p>
        <Button
          full
          loading={loading}
          onClick={() => {
            setLoading(true);
            void enter(other);
          }}
        >
          {tr(`continue_${type}`)}
        </Button>
        <Button variant="secondary" full onClick={switchNumber} loading={resending} disabled={loading}>
          {tr("otherNumber")}
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col">
      <h1 className="type-title">{t("title")}</h1>
      <p className="mt-2 text-base text-text-2">
        {t.rich("sentTo", {
          phone,
          num: (c) => (
            <bdi dir="ltr" className="font-semibold text-text">
              {c}
            </bdi>
          ),
        })}{" "}
        <Link href={loginHref} className="font-medium text-primary underline-offset-2 hover:underline">
          {t("changeNumber")}
        </Link>
      </p>

      <form
        className="mt-6"
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
      >
        <div dir="ltr" className="flex justify-between gap-2">
          {digits.map((d, i) => (
            <input
              key={i}
              ref={(el) => {
                inputs.current[i] = el;
              }}
              value={d}
              onChange={(e) => setDigit(i, e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Backspace" && !digits[i] && i > 0) inputs.current[i - 1]?.focus();
              }}
              inputMode="numeric"
              autoComplete={i === 0 ? "one-time-code" : "off"}
              aria-label={t("digit", { n: i + 1 })}
              disabled={!!deadEnd || loading}
              className={`h-14 w-full min-w-0 rounded-xl border-2 bg-surface text-center font-mono text-2xl font-semibold outline-none transition focus:border-primary disabled:opacity-50 ${
                error && !deadEnd ? "border-out" : "border-border"
              }`}
            />
          ))}
        </div>

        <div className="mt-4 flex flex-col gap-2 text-sm text-text-2" aria-live="polite">
          {otp && !expired && (
            <p className="flex items-center gap-1.5">
              <Icon name="clock" size={16} />
              {t("expiresIn", { time: mmss(expiresIn) })}
              {error?.attemptsLeft !== undefined && <> · {t("attemptsLeft", { count: error.attemptsLeft })}</>}
            </p>
          )}
          {expired && !error && <p className="font-medium text-out">{t("expired")}</p>}
          {errorText && <p className="font-medium text-out">{errorText}</p>}
          {resendIn > 0 && !deadEnd ? (
            <p>{t("resendIn", { time: mmss(resendIn) })}</p>
          ) : (
            <button
              type="button"
              onClick={resend}
              disabled={resending}
              className="w-fit py-1 font-semibold text-primary disabled:opacity-60"
            >
              {t("resend")}
            </button>
          )}
        </div>

        <div className="mt-8">
          {otp?.devCode && !deadEnd && (
            <div className="mb-4">
              <Notice type="info">{t("demoCode", { code: otp.devCode })}</Notice>
            </div>
          )}
          {deadEnd ? (
            <Button type="button" full onClick={resend} loading={resending}>
              {t("resend")}
            </Button>
          ) : (
            <Button type="submit" full loading={loading} disabled={code.length !== LENGTH}>
              {t("verify")}
            </Button>
          )}
        </div>
      </form>
    </div>
  );
}
