const modes = ["recruiter", "explorer", "engineer"] as const;
const surfaces = [
  "desktop",
  "profile",
  "projects",
  "project-detail",
  "live-project",
  "lab",
  "certifications",
  "terminal",
  "assistant",
  "engine-room",
  "discover",
  "journey",
  "trash",
  "contact",
  "palette",
  "other",
] as const;
export const categories = ["suggestion", "problem", "other"] as const;
export const MAX_MESSAGE = 1500;
export const MAX_ACTIVE_MS = 30_000;
export type Surface = (typeof surfaces)[number];
export type Category = (typeof categories)[number];
type Mode = (typeof modes)[number];

export interface Activity {
  eventId: string;
  visitorId: string;
  mode: Mode;
  surface: Surface;
  projectId: string | null;
  activeMs: number;
}

export interface Feedback {
  submissionId: string;
  mode: Mode;
  category: Category;
  message: string;
}

const uuid = (v: unknown): v is string =>
  typeof v === "string" &&
  /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(
    v,
  );

function member<T extends string>(
  list: readonly T[],
  value: unknown,
): value is T {
  return typeof value === "string" && list.some((item) => item === value);
}

function object(
  value: unknown,
  keys: number,
): value is Record<string, unknown> {
  return (
    value !== null &&
    typeof value === "object" &&
    !Array.isArray(value) &&
    Object.keys(value).length === keys
  );
}

export function parseActivity(
  value: unknown,
  knownProject: (id: string) => boolean,
): Activity | null {
  if (!object(value, 6)) return null;
  const { eventId, visitorId, mode, surface, projectId, activeMs } = value;
  if (
    !uuid(eventId) ||
    !uuid(visitorId) ||
    !member(modes, mode) ||
    !member(surfaces, surface) ||
    typeof activeMs !== "number" ||
    !Number.isInteger(activeMs) ||
    activeMs < 1 ||
    activeMs > MAX_ACTIVE_MS
  )
    return null;
  if (
    projectId !== null &&
    (typeof projectId !== "string" || !knownProject(projectId))
  )
    return null;
  if (
    (surface === "project-detail" || surface === "live-project") !==
    (projectId !== null)
  )
    return null;
  return { eventId, visitorId, mode, surface, projectId, activeMs };
}

export function parseFeedback(value: unknown): Feedback | null {
  if (!object(value, 4)) return null;
  const { submissionId, mode, category, message } = value;
  if (
    !uuid(submissionId) ||
    !member(modes, mode) ||
    !member(categories, category) ||
    typeof message !== "string" ||
    !message.trim() ||
    message.length > MAX_MESSAGE ||
    message.includes("\0")
  )
    return null;
  return { submissionId, mode, category, message: message.trim() };
}
