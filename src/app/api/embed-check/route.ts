import { NextResponse } from "next/server";
import { getProjects } from "@/data/registry/store";
import { evaluateEmbedding } from "@/features/live/embedding";
import { getLiveProjects } from "@/features/live/live-projects";

/** How long to wait for a project's site before saying we cannot tell. */
const EMBED_CHECK_TIMEOUT_MS = 4_000;

const json = (body: unknown, status = 200) =>
  NextResponse.json(body, {
    status,
    headers: {
      // The answer changes only when the site's headers do.
      "Cache-Control": "public, s-maxage=600, stale-while-revalidate=3600",
    },
  });

/**
 * Whether a project's recorded site allows itself to be shown in a frame on
 * this site. The caller names a project, never a URL: the only address this
 * route ever contacts is one the registry already holds for that project, so
 * it cannot be used to make requests to anywhere else.
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const projectId = url.searchParams.get("project");
  if (!projectId) return json({ error: "missing_project" }, 400);

  const live = getLiveProjects(getProjects(), "explorer").find(
    (project) => project.projectId === projectId,
  );
  if (!live) return json({ error: "unknown_project" }, 404);

  let response: Response;
  try {
    response = await fetch(live.url, {
      method: "GET",
      redirect: "follow",
      cache: "no-store",
      signal: AbortSignal.timeout(EMBED_CHECK_TIMEOUT_MS),
    });
    // Only the headers matter.
    void response.body?.cancel();
  } catch {
    return json({ embeddable: null });
  }

  const verdict = evaluateEmbedding(
    {
      xFrameOptions: response.headers.get("x-frame-options"),
      contentSecurityPolicy: response.headers.get("content-security-policy"),
    },
    url.origin,
    // After redirects: the page that is actually framed.
    response.url || live.url,
  );
  return json(verdict);
}
