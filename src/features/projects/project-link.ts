import { getProject } from "@/data/registry/store";

// Keep arbitrary query text out of the shell, analytics and history snapshots.
export const MISSING_PROJECT = "missing-project";
export function sharedProject(search: string) {
  const id = new URLSearchParams(search).get("project");
  return !id ? null : (getProject(id)?.id ?? MISSING_PROJECT);
}

export function projectLink(id: string) {
  const url = new URL("/", window.location.origin);
  url.searchParams.set("project", id);
  return url.href;
}
