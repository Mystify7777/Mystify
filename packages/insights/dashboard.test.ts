import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import { it, expect } from "vitest";
import {
  CONTACT_SQL,
  CONTACT_STATUS_SQL,
  EXPORT_NOTES_SQL,
  WEEKS_SQL,
  METRICS_SQL,
  STATUS_SQL,
  NOTES_SQL,
  type Metric,
} from "./dashboard";

it("keeps small cohorts and feedback out of the public projection while measuring private periods", async () => {
  const db = new PGlite();
  try {
    for (const file of [
      "001-foundation.sql",
      "002-public-summary.sql",
      "003-feedback-status.sql",
      "001-foundation.sql",
      "002-public-summary.sql",
      "003-feedback-status.sql",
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
    const notes = async (category: string, offset: number, status = "inbox") =>
      (await db.query(NOTES_SQL, [start, end, category, 1, offset, status]))
        .rows[0];
    expect(await notes("all", 0)).toMatchObject({
      unread: 2,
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
    const first = (await notes("all", 0)) as { notes: { id: string }[] };
    const id = first.notes[0].id;
    await db.query(STATUS_SQL, [id, "reviewed"]);
    expect(await notes("problem", 0, "reviewed")).toMatchObject({
      unread: 1,
      totalNotes: 1,
    });
    await db.query(STATUS_SQL, [id, "archived"]);
    expect(await notes("all", 0)).toMatchObject({
      totalNotes: 1,
      periodNotes: 1,
    });
    expect(await notes("all", 0, "archived")).toMatchObject({ totalNotes: 1 });
    await db.query(STATUS_SQL, [id, "unread"]);
    expect(await notes("all", 0, "unread")).toMatchObject({
      unread: 2,
      totalNotes: 2,
    });
  } finally {
    await db.close();
  }
}, 30000);

it("counts each returning browser once using retained visits before the selected window", async () => {
  const db = new PGlite();
  try {
    await db.exec(
      readFileSync(new URL("001-foundation.sql", import.meta.url), "utf8"),
    );
    const end = new Date();
    end.setUTCHours(0, 0, 0, 0);
    const day = (days: number) =>
      new Date(+end - days * 86400000).toISOString();
    async function samples(...minutes: number[]) {
      const id = crypto.randomUUID();
      for (const m of minutes)
        await db.query(
          "INSERT INTO insights.activity(event_id,visitor_id,received_at,mode,surface,active_ms) VALUES(gen_random_uuid(),$1,$2,'explorer','desktop',5000)",
          [id, new Date(+end - m * 60000).toISOString()],
        );
    }
    await samples(10 * 1440, 120, 90, 60); // earlier visit outside the range
    await samples(1450, 1430); // single visit crossing midnight
    await samples(3000, 2970, 110); // 30 minutes starts a return
    await samples(32 * 1440, 40); // previous visit expired
    const rows = (await db.query<Metric>(METRICS_SQL, [day(6), day(0)])).rows;
    expect(rows.find((m) => m.dimension === "overview")).toMatchObject({
      browsers: 4,
      returningBrowsers: 2,
      visits: 8,
    });
    const daily = (n: number) =>
      rows.find(
        (m) => m.dimension === "daily" && m.label === day(n).slice(0, 10),
      );
    expect(daily(3)).toMatchObject({ browsers: 1, returningBrowsers: 1 });
    expect(daily(2)).toMatchObject({ browsers: 1, returningBrowsers: 0 });
    expect(daily(1)).toMatchObject({ browsers: 4, returningBrowsers: 2 });
  } finally {
    await db.close();
  }
}, 30000);

it("compares complete UTC weeks without mixing feedback and activity", async () => {
  const db = new PGlite();
  try {
    for (const file of ["001-foundation.sql", "003-feedback-status.sql"])
      await db.exec(readFileSync(new URL(file, import.meta.url), "utf8"));
    await db.exec("SET TIME ZONE 'America/New_York'");
    const now = new Date();
    const today = Date.UTC(
      now.getUTCFullYear(),
      now.getUTCMonth(),
      now.getUTCDate(),
    );
    const date = (days: number) =>
      new Date(today - days * 86400000).toISOString();
    const read = async () =>
      (await db.query(WEEKS_SQL, [now.toISOString()])).rows;
    expect(await read()).toMatchObject([
      { visits: 0, browsers: 0, ms: 0, feedback: 0 },
      { visits: 0, browsers: 0, ms: 0, feedback: 0 },
    ]);
    const id = crypto.randomUUID();
    for (const n of [15, 14, 7, 1, 0]) {
      await db.query(
        "insert into insights.activity values(gen_random_uuid(),$1,$2,'engineer','desktop',null,5000)",
        [id, date(n)],
      );
      await db.query(
        "insert into insights.feedback values(gen_random_uuid(),$1,'explorer','other','test','archived')",
        [date(n)],
      );
    }
    expect(await read()).toEqual([
      {
        start: date(7).slice(0, 10),
        end: date(1).slice(0, 10),
        visits: 2,
        browsers: 1,
        returningBrowsers: 1,
        ms: 10000,
        feedback: 2,
      },
      {
        start: date(14).slice(0, 10),
        end: date(8).slice(0, 10),
        visits: 1,
        browsers: 1,
        returningBrowsers: 1,
        ms: 5000,
        feedback: 1,
      },
    ]);
  } finally {
    await db.close();
  }
}, 30000);

it("deduplicates project visits across windows and modes within the selected period", async () => {
  const db = new PGlite();
  try {
    await db.exec(
      readFileSync(new URL("001-foundation.sql", import.meta.url), "utf8"),
    );
    const now = Date.now();
    const a = crypto.randomUUID(),
      b = crypto.randomUUID();
    async function add(
      id: string,
      minutes: number,
      mode: string,
      project: string | null = "cybershield",
      surface = "project-detail",
    ) {
      await db.query(
        "insert into insights.activity values(gen_random_uuid(),$1,$2,$3,$4,$5,5000)",
        [
          id,
          new Date(now - minutes * 60000).toISOString(),
          mode,
          surface,
          project,
        ],
      );
    }
    await add(a, 600, "engineer");
    await add(a, 120, "engineer");
    await add(a, 119, "engineer", "cybershield", "live");
    await add(a, 118, "explorer");
    await add(a, 60, "engineer");
    await add(a, 15, "explorer");
    await add(b, 10, "explorer");
    await add(b, 9, "explorer", "other");
    await add(b, 8, "explorer", null, "desktop");
    const rows = (
      await db.query<Metric>(METRICS_SQL, [
        new Date(now - 180 * 60000).toISOString(),
        new Date(now).toISOString(),
      ])
    ).rows;
    const projects = rows.filter(
      (r) => r.dimension === "project" || r.dimension === "mode_project",
    );
    expect(projects).toHaveLength(5);
    expect(projects.find((r) => r.label === "cybershield")).toMatchObject({
      visits: 4,
      browsers: 2,
      ms: 30000,
    });
    expect(
      projects.find((r) => r.label === "engineer/cybershield"),
    ).toMatchObject({ visits: 2, browsers: 1, ms: 15000 });
    expect(
      projects.find((r) => r.label === "explorer/cybershield"),
    ).toMatchObject({ visits: 3, browsers: 2, ms: 15000 });
  } finally {
    await db.close();
  }
}, 30000);

it("exports matching inbox records across pages and excludes expired notes and IDs", async () => {
  const db = new PGlite();
  try {
    for (const file of ["001-foundation.sql", "003-feedback-status.sql"])
      await db.exec(readFileSync(new URL(file, import.meta.url), "utf8"));
    await db.exec(`insert into insights.feedback
 select gen_random_uuid(),now()-n*interval '1 day','engineer','problem','note '||n,'unread' from generate_series(1,8) n;
 insert into insights.feedback values
 (gen_random_uuid(),now(),'explorer','problem','hidden','archived'),
 (gen_random_uuid(),now(),'explorer','other','reviewed','reviewed'),
 (gen_random_uuid(),now()-interval '91 days','explorer','problem','expired','unread');`);
    const read = async (category: string, status: string) =>
      (
        await db.query<Record<string, unknown>>(EXPORT_NOTES_SQL, [
          new Date().toISOString(),
          category,
          status,
        ])
      ).rows;
    const rows = await read("problem", "inbox");
    expect(rows).toHaveLength(8);
    expect(Object.keys(rows[0])).toEqual([
      "at",
      "mode",
      "category",
      "status",
      "message",
    ]);
    expect(rows[7]).toMatchObject({ message: "note 8" });
    expect(await read("all", "inbox")).toHaveLength(9);
    expect(await read("problem", "archived")).toMatchObject([
      { message: "hidden" },
    ]);
  } finally {
    await db.close();
  }
}, 30000);

it("isolates contacts, deduplicates retries and hides expired messages", async () => {
  const db = new PGlite();
  try {
    for (const file of [
      "001-foundation.sql",
      "004-contact.sql",
      "004-contact.sql",
    ])
      await db.exec(readFileSync(new URL(file, import.meta.url), "utf8"));
    const id = crypto.randomUUID();
    for (const key of [id, id])
      await db.query(
        "INSERT INTO insights.contact_messages (submission_id,name,email,message) VALUES ($1,'Ada','ada@example.com','Private inquiry') ON CONFLICT DO NOTHING",
        [key],
      );
    const list = async (status: string) =>
      (await db.query(CONTACT_SQL, [status, 6, 0])).rows;
    expect(await list("inbox")).toHaveLength(1);
    expect(
      (await db.query("SELECT * FROM insights.feedback")).rows,
    ).toHaveLength(0);
    await db.query(CONTACT_STATUS_SQL, [id, "archived"]);
    expect(await list("inbox")).toHaveLength(0);
    expect(await list("archived")).toHaveLength(1);
    await db.exec(
      "UPDATE insights.contact_messages SET received_at=now()-interval '91 days'",
    );
    expect(await list("archived")).toHaveLength(0);
  } finally {
    await db.close();
  }
}, 30000);
