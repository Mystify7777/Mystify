import { NextResponse } from "next/server";
import { readBodyWithLimit } from "@/lib/bounded-body";
import {
  isHoneypotTripped,
  validateContactInput,
} from "@/features/recruiter/contact";
import {
  CONTACT_MAX_BODY_BYTES,
  CONTACT_UPSTREAM_TIMEOUT_MS,
  getClientIp,
  getContactRateLimiter,
  isJsonContentType,
  parseWebhookUrl,
} from "@/features/recruiter/contact-server";

const fail = (error: string, status: number, headers?: HeadersInit) =>
  NextResponse.json({ error }, { status, headers });

/**
 * Provider-agnostic contact delivery.
 *
 * A validated message is forwarded as JSON to CONTACT_WEBHOOK_URL. Without a
 * valid webhook the route answers 503, and when the upstream service fails it
 * answers 502, so the UI never reports a delivery that did not happen.
 * Upstream redirects are not followed: a 3xx is treated as a failed delivery.
 */
export async function POST(request: Request) {
  const rawWebhook = process.env.CONTACT_WEBHOOK_URL;
  const webhookUrl = parseWebhookUrl(rawWebhook);
  if (!webhookUrl) {
    if (rawWebhook?.trim()) {
      console.error("CONTACT_WEBHOOK_URL is set but is not a valid https URL.");
      return fail("invalid_config", 503);
    }
    return fail("not_configured", 503);
  }

  // Cross-site HTML forms cannot send JSON, so this also blocks drive-by posts.
  if (!isJsonContentType(request.headers.get("content-type"))) {
    return fail("unsupported_media_type", 415);
  }

  const limit = getContactRateLimiter(process.env).check(
    getClientIp(request.headers, process.env),
  );
  if (!limit.allowed) {
    return fail("rate_limited", 429, {
      "Retry-After": String(limit.retryAfterSeconds),
    });
  }

  const body = await readBodyWithLimit(request, CONTACT_MAX_BODY_BYTES);
  if (!body.ok) {
    return body.reason === "too_large"
      ? fail("too_large", 413)
      : fail("unreadable_body", 400);
  }

  let payload: unknown;
  try {
    payload = JSON.parse(body.text);
  } catch {
    return fail("invalid_json", 400);
  }

  // Bots fill the hidden field. Answer success without forwarding anything.
  if (isHoneypotTripped(payload)) {
    return NextResponse.json({ ok: true });
  }

  const result = validateContactInput(payload);
  if (!result.ok) {
    return NextResponse.json({ errors: result.errors }, { status: 422 });
  }

  const controller = new AbortController();
  const timer = setTimeout(
    () => controller.abort(),
    CONTACT_UPSTREAM_TIMEOUT_MS,
  );

  try {
    const upstream = await fetch(webhookUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({ ...result.value, source: "mystify-observatory" }),
      redirect: "manual",
      signal: controller.signal,
    });

    // The status code is the delivery acknowledgement. Release the response
    // body either way so the connection and its resources are not retained.
    const delivered = upstream.ok;
    await upstream.body?.cancel().catch(() => undefined);

    if (!delivered) return fail("upstream_failed", 502);
  } catch {
    return fail("upstream_failed", 502);
  } finally {
    clearTimeout(timer);
  }

  return NextResponse.json({ ok: true });
}
