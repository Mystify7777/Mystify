import { Pool } from "pg";

export type Days = 7 | 14 | 30;
export type Category = "all" | "suggestion" | "problem" | "other";
export type Status = "unread" | "reviewed" | "archived";
export interface Filters {
  status: Status | "inbox";
  days: Days;
  category: Category;
  page: number;
}
export interface Metric {
  dimension:
    | "overview"
    | "mode"
    | "surface"
    | "project"
    | "daily"
    | "mode_surface"
    | "mode_project";
  label: string;
  visits: number;
  browsers: number;
  returningBrowsers: number;
  ms: number;
}
export interface Note {
  id: string;
  status: Status;
  at: string;
  mode: string;
  category: string;
  message: string;
}
export interface Week extends Pick<
  Metric,
  "visits" | "browsers" | "returningBrowsers" | "ms"
> {
  feedback: number;
  start: string;
  end: string;
}
export interface Dashboard {
  weeks: Week[];
  metrics: Metric[];
  notes: Note[];
  unread: number;
  totalNotes: number;
  periodNotes: number;
  start: string;
  end: string;
}
export interface PublicSummary {
  visits: number;
  seconds: number;
  leadingMode: "explorer" | "engineer" | "recruiter" | null;
}
export const PAGE_SIZE = 6;

const pools = new Map<string, Pool>();
function connection(role: "reader" | "summary") {
  const url =
    role === "reader"
      ? process.env.INSIGHTS_READER_URL
      : process.env.INSIGHTS_SUMMARY_URL;
  if (!url) throw new Error("Missing insights connection");
  const existing = pools.get(role);
  if (existing) return existing;
  const pool = new Pool({
    connectionString: url,
    max: 2,
    connectionTimeoutMillis: 3000,
    idleTimeoutMillis: 10000,
    query_timeout: 8000,
  });
  pool.on("error", () => console.error("Insights reader disconnected."));
  pools.set(role, pool);
  return pool;
}

// The existing sessions view owns the 30-minute gap rule. Group active visits
// per UTC day independently. A visit crossing midnight contributes to both days.
export const METRICS_SQL = `
WITH activity AS (
 SELECT visitor_id, visit, active_ms, mode, surface, project_id,
        to_char(received_at AT TIME ZONE 'UTC','YYYY-MM-DD') AS day
 FROM insights.sessions WHERE received_at >= $1::timestamptz AND received_at <= $2::timestamptz
)
SELECT dimension, label,
 count(DISTINCT (visitor_id,visit))::int AS visits,
 count(DISTINCT visitor_id)::int AS browsers,
 count(DISTINCT visitor_id) FILTER (WHERE visit > 1)::int AS "returningBrowsers",
 sum(active_ms)::float8 AS ms
FROM activity CROSS JOIN LATERAL (VALUES
 ('overview','all'), ('mode',mode), ('project',project_id), ('surface',surface),
 ('mode_surface',mode || '/' || surface), ('mode_project',mode || '/' || project_id), ('daily',day)
) groups(dimension,label)
WHERE label IS NOT NULL
GROUP BY dimension,label ORDER BY ms DESC,label`;

// Use two complete UTC weeks ending at today's midnight, independent of the overview.
export const WEEKS_SQL = `
WITH bounds AS (
 SELECT ($1::timestamptz AT TIME ZONE 'UTC')::date AS today
), windows AS (
 SELECT (today - n)::timestamp AT TIME ZONE 'UTC' AS lo,
        (today - n + 7)::timestamp AT TIME ZONE 'UTC' AS hi
 FROM bounds CROSS JOIN (VALUES (7),(14)) AS offsets(n)
)
SELECT to_char(lo AT TIME ZONE 'UTC','YYYY-MM-DD') AS start,
       to_char((hi AT TIME ZONE 'UTC') - interval '1 day','YYYY-MM-DD') AS "end",
       count(DISTINCT (visitor_id,visit)) FILTER (WHERE visitor_id IS NOT NULL)::int AS visits,
       count(DISTINCT visitor_id)::int AS browsers,
       count(DISTINCT visitor_id) FILTER (WHERE visit > 1)::int AS "returningBrowsers",
       coalesce(sum(active_ms),0)::float8 AS ms,
       (SELECT count(*)::int FROM insights.feedback f WHERE f.received_at >= lo AND f.received_at < hi) AS feedback
FROM windows LEFT JOIN insights.sessions s ON s.received_at >= lo AND s.received_at < hi
GROUP BY lo,hi ORDER BY lo DESC`;

export const NOTES_SQL = `
WITH recent AS (
 SELECT received_at, submission_id, status, mode, category, message
 FROM insights.feedback
 WHERE received_at > $2::timestamptz - interval '90 days' AND received_at <= $2::timestamptz
), filtered AS (
 SELECT * FROM recent WHERE ($3::text = 'all' OR category=$3)
 AND (CASE WHEN $6::text='inbox' THEN status <> 'archived' ELSE status=$6 END)
), page AS (
 SELECT received_at AS at,submission_id AS id,status,mode,category,message FROM filtered
 ORDER BY received_at DESC,submission_id DESC LIMIT $4 OFFSET $5
)
SELECT (SELECT count(*)::int FROM recent WHERE received_at >= $1::timestamptz) AS "periodNotes",
       (SELECT count(*)::int FROM recent WHERE status='unread') AS unread,
       (SELECT count(*)::int FROM filtered) AS "totalNotes",
       coalesce((SELECT json_agg(page) FROM page),'[]') AS notes`;

function period(days: Days, now: Date) {
  const from = new Date(now);
  from.setUTCHours(0, 0, 0, 0);
  from.setUTCDate(from.getUTCDate() - days + 1);
  return { start: from.toISOString(), end: now.toISOString() };
}

export async function exportMetrics(days: Days, now: Date) {
  const { start, end } = period(days, now);
  const { rows } = await connection("reader").query<Metric>(METRICS_SQL, [
    start,
    end,
  ]);
  return { start, end, metrics: rows };
}

export async function ownerReport(
  { days, category, page, status }: Filters,
  now = new Date(),
): Promise<Dashboard> {
  const db = connection("reader");
  const { start, end } = period(days, now);
  const [metrics, feedback, weeks] = await Promise.all([
    db.query<Metric>(METRICS_SQL, [start, end]),
    db.query<
      Pick<Dashboard, "notes" | "unread" | "totalNotes" | "periodNotes">
    >(NOTES_SQL, [
      start,
      end,
      category,
      PAGE_SIZE,
      (page - 1) * PAGE_SIZE,
      status,
    ]),
    db.query<Week>(WEEKS_SQL, [end]),
  ]);
  return {
    start,
    end,
    metrics: metrics.rows,
    weeks: weeks.rows,
    ...feedback.rows[0],
  };
}

// Fixed query and explicit output fields are a second boundary after the DB view.
export async function publicSummary(): Promise<PublicSummary | null> {
  const { rows } = await connection("summary").query(
    "SELECT approx_visits,approx_seconds,leading_mode FROM insights.public_summary",
  );
  const row = rows[0];
  if (!row) return null;
  const mode = row.leading_mode;
  return {
    visits: Number(row.approx_visits),
    seconds: Number(row.approx_seconds),
    leadingMode:
      mode === "recruiter" || mode === "explorer" || mode === "engineer"
        ? mode
        : null,
  };
}

export const STATUS_SQL =
  "UPDATE insights.feedback SET status=$2 WHERE submission_id=$1 AND received_at > now() - interval '90 days'";
export async function setFeedbackStatus(id: string, status: Status) {
  const result = await connection("reader").query(STATUS_SQL, [id, status]);
  return result.rowCount === 1;
}

export const EXPORT_NOTES_SQL = `
 SELECT received_at AS at,mode,category,status,message
 FROM insights.feedback
 WHERE received_at > $1::timestamptz - interval '90 days' AND received_at <= $1::timestamptz
 AND ($2::text='all' OR category=$2)
 AND (CASE WHEN $3::text='inbox' THEN status <> 'archived' ELSE status=$3 END)
 ORDER BY received_at DESC,submission_id DESC`;

export async function exportFeedback({ category, status }: Filters, now: Date) {
  const { rows } = await connection("reader").query<
    Omit<Note, "id" | "at"> & { at: Date }
  >(EXPORT_NOTES_SQL, [now.toISOString(), category, status]);
  return rows;
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  message: string;
  at: Date;
  status: Status;
}
export const CONTACT_SQL = `SELECT submission_id AS id, name,email,message, received_at AS at,status
 FROM insights.contact_messages WHERE received_at > now() - interval '90 days'
 AND (CASE WHEN $1='inbox' THEN status <> 'archived' ELSE status=$1 END)
 ORDER BY received_at DESC, submission_id LIMIT $2 OFFSET $3`;
export const CONTACT_STATUS_SQL =
  "UPDATE insights.contact_messages SET status=$2 WHERE submission_id=$1 AND received_at > now() - interval '90 days'";
export async function contactInbox(status: Filters["status"], page: number) {
  const db = connection("reader");
  const { rows } = await db.query<ContactMessage>(CONTACT_SQL, [
    status,
    PAGE_SIZE + 1,
    (page - 1) * PAGE_SIZE,
  ]);
  const count = await db.query<{ unread: number }>(
    "SELECT count(*)::int AS unread FROM insights.contact_messages WHERE status='unread' AND received_at > now() - interval '90 days'",
  );
  return {
    items: rows.slice(0, PAGE_SIZE),
    more: rows.length > PAGE_SIZE,
    unread: count.rows[0]?.unread ?? 0,
    status,
    page,
  };
}
export async function setContactStatus(id: string, status: Status) {
  return (
    (await connection("reader").query(CONTACT_STATUS_SQL, [id, status]))
      .rowCount === 1
  );
}
