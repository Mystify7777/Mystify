import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import { it, expect } from "vitest";
import { METRICS_SQL, NOTES_SQL, type Metric } from "./dashboard";

it("keeps small cohorts and feedback out of the public projection while measuring private periods", async () => {
  const db = new PGlite();
  try {
    for (const file of [
      "001-foundation.sql",
      "002-public-summary.sql",
      "001-foundation.sql",
      "002-public-summary.sql",
    ]) {
      await db.exec(readFileSync(new URL(file, import.meta.url), "utf8"));
    }
    const summary = async () =>
      (await db.query("select * from insights.public_summary")).rows;
    await db.exec(`insert into insights.feedback values
 (gen_random_uuid(),now(),'explorer','problem','private'),
 (gen_random_uuid(),now()-interval '8 days','engineer','other','older'),
 (gen_random_uuid(),now()-interval '91 days','engineer','problem','expired')`);
    const add = async (count: number, mode: string, ms: number) => {
      await db.query(
        `insert into insights.activity
 select gen_random_uuid(),gen_random_uuid(),now(),$1,'project-detail','cybershield',$2
 from generate_series(1,$3::integer)`,
        [mode, ms, count],
      );
    };
    await add(9, "explorer", 1000);
    expect(await summary()).toEqual([]);
    await add(1, "engineer", 30000);
    expect(await summary()).toEqual([
      { approx_visits: 10, approx_seconds: 0, leading_mode: null },
    ]);
    await add(4, "engineer", 30000);
    expect(await summary()).toEqual([
      { approx_visits: 10, approx_seconds: 15, leading_mode: "engineer" },
    ]);
    await db.exec(
      `insert into insights.activity values(gen_random_uuid(),gen_random_uuid(),now()-interval '8 days','recruiter','desktop',null,500)`,
    );
    const start = new Date(Date.now() - 6 * 86400000).toISOString(),
      end = new Date(Date.now() + 60000).toISOString();
    const stats = (await db.query<Metric>(METRICS_SQL, [start, end])).rows;
    expect(stats.find((m) => m.dimension === "overview")).toMatchObject({
      visits: 14,
      browsers: 14,
      ms: 159000,
    });
    expect(
      stats.find(
        (m) =>
          m.dimension === "mode_surface" &&
          m.label === "engineer/project-detail",
      )?.visits,
    ).toBe(5);
    const notes = async (category: string, offset: number) =>
      (await db.query(NOTES_SQL, [start, end, category, 1, offset])).rows[0];
    expect(await notes("all", 0)).toMatchObject({
      totalNotes: 2,
      periodNotes: 1,
      notes: [{ message: "private" }],
    });
    expect(await notes("all", 1)).toMatchObject({
      notes: [{ message: "older" }],
    });
    expect(await notes("problem", 0)).toMatchObject({
      totalNotes: 1,
      notes: [{ message: "private" }],
    });
    expect(await notes("other", 1)).toMatchObject({ totalNotes: 1, notes: [] });
  } finally {
    await db.close();
  }
}, 30000);
