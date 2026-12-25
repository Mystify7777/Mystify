import { timingSafeEqual } from "node:crypto";
import { Client } from "pg";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  const url = process.env.INSIGHTS_RETENTION_URL;
  const provided = Buffer.from(request.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${secret}`);
  if (
    !secret ||
    provided.length !== expected.length ||
    !timingSafeEqual(provided, expected)
  )
    return new Response("Unauthorized", { status: 401 });
  if (!url) return new Response("Unavailable", { status: 503 });
  const db = new Client({
    connectionString: url,
    connectionTimeoutMillis: 5000,
    statement_timeout: 15000,
  });
  try {
    await db.connect();
    await db.query("SELECT insights.prune_expired()");
    return Response.json(
      { ok: true },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return new Response("Retention failed", { status: 503 });
  } finally {
    await db.end().catch(() => {});
  }
}
