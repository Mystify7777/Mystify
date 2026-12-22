import "server-only";
import {
  exportFeedback,
  exportMetrics,
  type Filters,
  type Metric,
} from "@mystify/insights/dashboard";
import { getProject } from "@/data/registry/store";
import { projectLabel } from "@/features/projects/portfolio";
import { daily } from "./model";

type Cell = string | number;
type Kind = "analytics" | "apps" | "projects" | "modes" | "feedback";

function encode(value: Cell) {
  if (typeof value === "number") return String(value);
  // Neutralize formula-like text even after whitespace or invisible characters.
  const safe = /^[\s\p{Cc}\p{Cf}]*[=+@\-＝＋－＠]|^[\t\r\n]/u.test(value)
    ? "'" + value
    : value;
  return '"' + safe.replaceAll('"', '""') + '"';
}

function csv(rows: Iterable<Cell[]>) {
  const iter = rows[Symbol.iterator]();
  const encoder = new TextEncoder();
  let prefix = "\uFEFF";
  return new ReadableStream<Uint8Array>({
    pull(controller) {
      const row = iter.next();
      if (row.done) {
        controller.close();
        return;
      }
      controller.enqueue(
        encoder.encode(prefix + row.value.map(encode).join(",") + "\r\n"),
      );
      prefix = "";
    },
  });
}

function totals(r: Pick<Metric, "visits" | "browsers" | "ms">) {
  return [
    r.visits,
    r.browsers,
    r.visits - r.browsers,
    r.ms / 1000,
    r.visits ? Number((r.ms / r.visits / 1000).toFixed(3)) : "",
  ];
}
const columns = [
  "visits",
  "unique_browsers",
  "repeat_visits",
  "active_seconds",
  "avg_seconds_per_visit",
];

export async function download(
  kind: Kind,
  selection: Filters,
  mode: string,
  now: Date,
) {
  if (kind === "feedback") {
    const notes = await exportFeedback(selection, now);
    return csv(
      (function* () {
        yield ["received_utc", "mode", "category", "status", "message"];
        for (const n of notes)
          yield [n.at.toISOString(), n.mode, n.category, n.status, n.message];
      })(),
    );
  }
  const report = await exportMetrics(selection.days, now);
  const rows: Cell[][] = [];
  if (kind === "analytics") {
    rows.push([
      "period_utc",
      ...columns,
      "new_browsers",
      "returning_browsers",
      "return_rate_percent",
    ]);
    const overview = report.metrics.find((r) => r.dimension === "overview") ?? {
      visits: 0,
      browsers: 0,
      returningBrowsers: 0,
      ms: 0,
    };
    for (const r of [
      {
        ...overview,
        date: report.start.slice(0, 10) + " to " + report.end.slice(0, 10),
      },
      ...daily(report, selection.days),
    ]) {
      rows.push([
        r.date,
        ...totals(r),
        r.browsers - r.returningBrowsers,
        r.returningBrowsers,
        r.browsers
          ? Number(((100 * r.returningBrowsers) / r.browsers).toFixed(2))
          : "",
      ]);
    }
  } else if (kind === "modes") {
    rows.push(["mode", ...columns, "active_time_percent"]);
    const ms = report.metrics.find((r) => r.dimension === "overview")?.ms;
    for (const r of report.metrics.filter((r) => r.dimension === "mode"))
      rows.push([
        r.label,
        ...totals(r),
        ms ? Number(((100 * r.ms) / ms).toFixed(2)) : "",
      ]);
  } else {
    const project = kind === "projects";
    const dimension =
      (mode === "all" ? "" : "mode_") + (project ? "project" : "surface");
    rows.push([
      "mode",
      ...(project ? ["project_id", "project"] : ["app_or_view"]),
      ...columns,
    ]);
    for (const r of report.metrics) {
      if (
        r.dimension !== dimension ||
        (mode !== "all" && !r.label.startsWith(mode + "/"))
      )
        continue;
      const id = mode === "all" ? r.label : r.label.slice(mode.length + 1);
      const item = project && getProject(id);
      rows.push([
        mode,
        id,
        ...(project ? [item ? projectLabel(item) : id] : []),
        ...totals(r),
      ]);
    }
  }
  return csv(rows);
}
