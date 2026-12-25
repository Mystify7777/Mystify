import { readFile } from "node:fs/promises";
import pg from "pg";

const action = process.argv[2];
const connectionString = process.env.INSIGHTS_ADMIN_URL;
if (!connectionString) {
  throw new Error("Set INSIGHTS_ADMIN_URL for the intended database first.");
}

const sql = (name) => readFile(new URL(name, import.meta.url), "utf8");
const db = new pg.Client({ connectionString, connectionTimeoutMillis: 5000 });
try {
  await db.connect();
  switch (action) {
    case "migrate":
      await db.query(await sql("001-foundation.sql"));
      await db.query(await sql("002-public-summary.sql"));
      await db.query(await sql("003-feedback-status.sql"));
      await db.query(await sql("004-contact.sql"));
      await db.query(await sql("005-retention.sql"));
      console.log("Applied insights schemas 001 through 005.");
      break;
    case "report": {
      const { rows } = await db.query(await sql("report.sql"));
      console.log("Last 30 days of measured activity");
      if (rows.length) console.table(rows);
      else console.log("No measured visits.");
      break;
    }
    case "feedback": {
      const { rows } = await db.query(
        "SELECT received_at, mode, category, message FROM insights.feedback ORDER BY received_at DESC LIMIT 50",
      );
      // JSON escapes terminal control characters in user-supplied text.
      console.log(JSON.stringify(rows, null, 2));
      break;
    }
    case "prune": {
      const result = await db.query(`
        WITH expired AS (
          DELETE FROM insights.activity WHERE received_at < now() - interval '30 days' RETURNING 1
        ), old_contacts AS (
          DELETE FROM insights.contact_messages WHERE received_at < now() - interval '90 days' RETURNING 1
        ), old_feedback AS (
          DELETE FROM insights.feedback WHERE received_at < now() - interval '90 days' RETURNING 1
        )
        SELECT (SELECT count(*) FROM expired) AS activity_deleted,
               (SELECT count(*) FROM old_feedback) AS feedback_deleted,
               (SELECT count(*) FROM old_contacts) AS contacts_deleted
      `);
      console.table(result.rows);
      break;
    }
    default:
      throw new Error("Unknown command");
  }
} catch (error) {
  console.error(
    "Database command failed.",
    error.code ?? "Check configuration and connectivity.",
  );
  process.exitCode = 1;
} finally {
  await db.end();
}
