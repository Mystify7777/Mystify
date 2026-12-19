import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import { expect, it } from "vitest";

const sql = (name: string) =>
  readFileSync(new URL(name, import.meta.url), "utf8");

it("migrates twice and separates sessions, repeat browsers, modes and projects over a rolling window", async () => {
  const db = new PGlite();
  try {
    await db.exec(sql("001-foundation.sql"));
    await db.exec(sql("001-foundation.sql"));
    expect((await db.query(sql("report.sql"))).rows).toEqual([]);
    const a = crypto.randomUUID(),
      b = crypto.randomUUID();
    const id = crypto.randomUUID();
    async function add(
      visitor: string,
      minutes: number,
      ms: number,
      mode = "explorer",
      event = crypto.randomUUID(),
    ) {
      await db.query(
        `INSERT INTO insights.activity
        VALUES ($1, $2, now() - $3::int * interval '1 minute', $4, 'project-detail', 'cybershield', $5)
        ON CONFLICT DO NOTHING`,
        [event, visitor, minutes, mode, ms],
      );
    }
    await add(a, 60, 10000, "recruiter", id);
    await add(a, 60, 10000, "recruiter", id);
    await add(a, 59, 5000);
    await add(a, 10, 15000);
    await add(b, 9, 30000);
    await add(b, 31 * 1440, 10000);
    const { rows } = await db.query<{
      dimension: string;
      label: string;
      active_seconds: string;
    }>(sql("report.sql"));
    expect(rows[0]).toMatchObject({
      visits: 3,
      unique_browsers: 2,
      active_seconds: "60.00",
      avg_seconds_per_visit: "20.00",
    });
    expect(
      rows.filter((r) => r.dimension === "mode").map((r) => r.label),
    ).toEqual(["explorer", "recruiter"]);
    expect(rows.find((r) => r.dimension === "project")).toMatchObject({
      label: "cybershield",
      active_seconds: "60.00",
    });
  } finally {
    await db.close();
  }
}, 30000);
