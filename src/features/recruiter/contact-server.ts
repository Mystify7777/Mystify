import { isIP } from "node:net";
import { createRateLimiter } from "@/lib/rate-limit";

type Env = Readonly<Record<string, string | undefined>>;

/** Bytes, not characters. Sized for a 2,000-character message plus JSON overhead. */
export const CONTACT_MAX_BODY_BYTES = 16_384;
export const CONTACT_UPSTREAM_TIMEOUT_MS = 8_000;

const DEFAULT_RATE_LIMIT_MAX = 5;
const DEFAULT_RATE_LIMIT_WINDOW_SECONDS = 600;
const LOOPBACK_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);

/**
 * Validates CONTACT_WEBHOOK_URL. Only https is accepted (plain http is allowed
 * for loopback so local testing works). URLs carrying credentials are
 * rejected. The value is operator-set configuration, not user input, so no
 * private-network blocking is attempted.
 */
export function parseWebhookUrl(raw: string | undefined): URL | null {
  const value = raw?.trim();
  if (!value) return null;

  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return null;
  }

  if (url.username || url.password) return null;
  if (url.protocol === "https:") return url;
  if (url.protocol === "http:" && LOOPBACK_HOSTS.has(url.hostname)) return url;
  return null;
}

/**
 * True only for the exact media type application/json. Parameters such as
 * `; charset=utf-8` are ignored; look-alikes (application/jsonx,
 * text/plain; application/json) are not accepted.
 */
export function isJsonContentType(header: string | null): boolean {
  return header?.split(";")[0].trim().toLowerCase() === "application/json";
}

function positiveInt(raw: string | undefined, fallback: number): number {
  const parsed = Number(raw);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}

export function getRateLimitConfig(env: Env) {
  return {
    max: positiveInt(env.CONTACT_RATE_LIMIT_MAX, DEFAULT_RATE_LIMIT_MAX),
    windowMs:
      positiveInt(
        env.CONTACT_RATE_LIMIT_WINDOW_SECONDS,
        DEFAULT_RATE_LIMIT_WINDOW_SECONDS,
      ) * 1000,
  };
}

/**
 * Resolves the client IP without trusting arbitrary headers.
 *
 * A forwarding header is only read when the deployment says it is trustworthy:
 * - On Vercel (VERCEL is set) `x-real-ip` is used. Vercel overwrites
 *   forwarding headers and does not pass through client-supplied IPs.
 * - Elsewhere, set CONTACT_TRUSTED_IP_HEADER to a header your own proxy
 *   controls. If it holds a comma list, the last entry (appended by the
 *   nearest trusted proxy) is used.
 * With neither, every header is ignored and all clients share one bucket,
 * which fails safe: a spoofed header cannot buy extra attempts.
 */
export function getClientIp(headers: Headers, env: Env): string {
  const configured = env.CONTACT_TRUSTED_IP_HEADER?.trim().toLowerCase();
  const headerName = configured || (env.VERCEL ? "x-real-ip" : "");
  if (!headerName) return "unknown";

  const raw = headers.get(headerName);
  if (!raw) return "unknown";

  const candidate = raw.split(",").at(-1)?.trim() ?? "";
  return isIP(candidate) ? candidate.toLowerCase() : "unknown";
}

let limiter: ReturnType<typeof createRateLimiter> | null = null;
let limiterKey = "";

export function getContactRateLimiter(env: Env) {
  const config = getRateLimitConfig(env);
  const key = `${config.max}:${config.windowMs}`;

  if (!limiter || key !== limiterKey) {
    limiter = createRateLimiter(config);
    limiterKey = key;
  }
  return limiter;
}

/** Test helper: forget all rate-limit state. */
export function resetContactRateLimiter() {
  limiter = null;
  limiterKey = "";
}

export function contactDelivery(env: Env) {
  if (env.CONTACT_DELIVERY === "inbox")
    return env.INSIGHTS_DATABASE_URL && env.INSIGHTS_READER_URL
      ? "inbox"
      : null;
  if (env.CONTACT_DELIVERY && env.CONTACT_DELIVERY !== "webhook") return null;
  return parseWebhookUrl(env.CONTACT_WEBHOOK_URL) ? "webhook" : null;
}
