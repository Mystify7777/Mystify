import { Pool } from "pg";
import type { Activity, Feedback } from "./contract";

let pool: Pool | undefined;
function database() {
  const connectionString = process.env.INSIGHTS_DATABASE_URL;
  if (!connectionString) throw new Error("Insights storage unavailable");
  if (!pool) {
    pool = new Pool({
      connectionString,
      max: 2,
      idleTimeoutMillis: 10_000,
      connectionTimeoutMillis: 3000,
      query_timeout: 5000,
    });
    pool.on("error", () => console.error("Insights database disconnected."));
  }
  return pool;
}

export async function saveActivity(entry: Activity) {
  await database().query(
    `INSERT INTO insights.activity (event_id,visitor_id,mode,surface,project_id,active_ms)
     VALUES ($1,$2,$3,$4,$5,$6) ON CONFLICT DO NOTHING`,
    [
      entry.eventId,
      entry.visitorId,
      entry.mode,
      entry.surface,
      entry.projectId,
      entry.activeMs,
    ],
  );
}

export async function saveFeedback(entry: Feedback) {
  await database().query(
    `INSERT INTO insights.feedback (submission_id,mode,category,message)
     VALUES ($1,$2,$3,$4) ON CONFLICT DO NOTHING`,
    [entry.submissionId, entry.mode, entry.category, entry.message],
  );
}

export async function saveContact(
  id: string,
  entry: { name: string; email: string; message: string },
) {
  await database().query(
    `INSERT INTO insights.contact_messages (submission_id,name,email,message)
 VALUES ($1,$2,$3,$4) ON CONFLICT DO NOTHING`,
    [id, entry.name, entry.email, entry.message],
  );
}
