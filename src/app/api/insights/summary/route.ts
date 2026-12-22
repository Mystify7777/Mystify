import { publicSummary } from "@mystify/insights/dashboard";

export const dynamic = "force-dynamic";

export async function GET() {
  if (
    process.env.INSIGHTS_ENABLED !== "true" ||
    !process.env.INSIGHTS_SUMMARY_URL
  )
    return new Response(null, { status: 503 });
  try {
    const summary = await publicSummary();
    return Response.json(
      { summary },
      { headers: { "Cache-Control": "public, max-age=300, s-maxage=3600" } },
    );
  } catch {
    return new Response(null, { status: 503 });
  }
}
