import { getServerSession } from "next-auth";
import { ownerAuth, ownerSession } from "@/features/owner/auth";
import { filters, modes } from "@/features/owner/model";
import { download } from "@/features/owner/csv";

export const dynamic = "force-dynamic";
export async function GET(request: Request) {
  const headers = new Headers({
    "Cache-Control": "private, no-store",
    "X-Content-Type-Options": "nosniff",
    "X-Robots-Tag": "noindex",
  });
  const fail = (status: number) =>
    new Response(
      status === 401
        ? "Sign in to the owner dashboard."
        : "Export unavailable.",
      { status, headers },
    );
  try {
    const auth = ownerAuth();
    if (!auth || !ownerSession(await getServerSession(auth))) return fail(401);
    const query = new URL(request.url).searchParams;
    const kind = query.get("kind");
    if (
      kind !== "analytics" &&
      kind !== "modes" &&
      kind !== "projects" &&
      kind !== "apps" &&
      kind !== "feedback"
    )
      return fail(400);
    const selection = filters(Object.fromEntries(query));
    const mode = query.get("mode") ?? "all";
    if (mode !== "all" && !modes.some((m) => m === mode)) return fail(400);
    if (
      kind === "feedback" &&
      ((query.has("category") &&
        query.get("category") !== selection.category) ||
        (query.has("status") && query.get("status") !== selection.status))
    )
      return fail(400);
    if (query.has("days") && query.get("days") !== String(selection.days))
      return fail(400);
    const now = new Date();
    const file = await download(kind, selection, mode, now);
    const scope =
      kind === "feedback"
        ? selection.status + "-" + selection.category + "-90d"
        : selection.days +
          "d" +
          (kind === "projects" || kind === "apps" ? "-" + mode : "");
    headers.set("Content-Type", "text/csv; charset=utf-8");
    headers.set(
      "Content-Disposition",
      'attachment; filename="mystify-' +
        kind +
        "-" +
        scope +
        "-" +
        now.toISOString().slice(0, 10) +
        '.csv"',
    );
    return new Response(file, { headers });
  } catch {
    return fail(503);
  }
}
