import { getServerSession } from "next-auth";
import { ownerAuth, ownerSession } from "@/features/owner/auth";
import { parseActivity, parseFeedback } from "@mystify/insights/contract";
import { saveActivity, saveFeedback } from "@mystify/insights/server";
import { getProject } from "@/data/registry/store";
import {
  getClientIp,
  isJsonContentType,
} from "@/features/recruiter/contact-server";
import { readBodyWithLimit } from "@/lib/bounded-body";
import { createRateLimiter } from "@/lib/rate-limit";

const limits = {
  analytics: createRateLimiter({ max: 120, windowMs: 60_000 }),
  feedback: createRateLimiter({ max: 5, windowMs: 600_000 }),
};

const fail = (status: number, error: string) =>
  Response.json({ error }, { status });

export async function ingest(request: Request, kind: keyof typeof limits) {
  if (
    process.env.INSIGHTS_ENABLED !== "true" ||
    !process.env.INSIGHTS_DATABASE_URL
  )
    return fail(503, "unavailable");
  const { headers } = request;
  if (!isJsonContentType(headers.get("content-type")))
    return fail(415, "unsupported_media_type");
  const origin = headers.get("origin");
  // Next may normalize loopback addresses to localhost in request.url.
  // Browsers send the authority they actually visited in Host.
  const url = new URL(request.url);
  const expected = url.protocol + "//" + (headers.get("host") ?? url.host);
  if (
    (origin && origin !== expected) ||
    headers.get("sec-fetch-site") === "cross-site"
  )
    return fail(403, "invalid_origin");
  if (
    kind === "analytics" &&
    (headers.get("sec-gpc") === "1" || headers.get("dnt") === "1")
  )
    return fail(403, "privacy_preference");

  const limit = limits[kind].check(getClientIp(headers, process.env));
  if (!limit.allowed)
    return Response.json(
      { error: "rate_limited" },
      {
        status: 429,
        headers: { "Retry-After": String(limit.retryAfterSeconds) },
      },
    );
  const body = await readBodyWithLimit(
    request,
    kind === "feedback" ? 10_240 : 1024,
  );
  if (!body.ok)
    return fail(body.reason === "too_large" ? 413 : 400, body.reason);
  let data: unknown;
  try {
    data = JSON.parse(body.text);
  } catch {
    return fail(400, "invalid_json");
  }

  try {
    if (kind === "analytics") {
      const entry = parseActivity(data, (id) => Boolean(getProject(id)));
      if (!entry) return fail(422, "invalid_activity");
      // Decide at receipt so existing tabs follow sign-in and sign-out.
      // Return the usual response without writing an owner sample.
      if (headers.has("cookie")) {
        const options = ownerAuth();
        if (options && ownerSession(await getServerSession(options)))
          return Response.json({ ok: true });
      }
      await saveActivity(entry);
    } else {
      const entry = parseFeedback(data);
      if (!entry) return fail(422, "invalid_feedback");
      await saveFeedback(entry);
    }
    return Response.json({ ok: true });
  } catch {
    // Avoid logging visitor data, SQL parameters, or connection details.
    console.error("Insights write failed:", kind);
    return fail(503, "unavailable");
  }
}
