import type { Dashboard, Filters, Metric } from "@mystify/insights/dashboard";

type Search = Record<string, string | string[] | undefined>;
export function filters(query: Search): Filters {
  const { days, category, page, status } = query;
  return {
    status:
      status === "unread" || status === "reviewed" || status === "archived"
        ? status
        : "inbox",
    days: days === "30" ? 30 : days === "14" ? 14 : 7,
    category:
      category === "suggestion" ||
      category === "problem" ||
      category === "other"
        ? category
        : "all",
    page:
      typeof page === "string" && /^[1-9]\d{0,5}$/.test(page)
        ? Number(page)
        : 1,
  };
}

export function link({ days, category, page, status }: Filters) {
  return (
    `/owner?days=${days}&category=${category}&page=${page}` +
    (status === "inbox" ? "" : "&status=" + status)
  );
}

export function duration(ms: number) {
  if (ms > 0 && ms < 1000) return "<1s";
  const seconds = Math.round(ms / 1000);
  if (seconds >= 3600)
    return (
      Math.floor(seconds / 3600) +
      "h " +
      Math.floor((seconds % 3600) / 60) +
      "m"
    );
  return seconds >= 60
    ? Math.floor(seconds / 60) + "m " + (seconds % 60) + "s"
    : seconds + "s";
}

export function prettyDay(iso: string) {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

export function daily(
  report: Pick<Dashboard, "start" | "metrics">,
  days: number,
) {
  const dates = new Map(
    report.metrics
      .filter((row) => row.dimension === "daily")
      .map((row) => [row.label, row]),
  );
  return Array.from({ length: days }, (_, i) => {
    const date = new Date(Date.parse(report.start) + i * 86400000)
      .toISOString()
      .slice(0, 10);
    const row = dates.get(date);
    return {
      date,
      visits: row?.visits ?? 0,
      browsers: row?.browsers ?? 0,
      returningBrowsers: row?.returningBrowsers ?? 0,
      ms: row?.ms ?? 0,
    };
  });
}

export function average(row?: Metric) {
  return row?.visits ? duration(row.ms / row.visits) : "—";
}
export const modes = ["recruiter", "explorer", "engineer"] as const;
export const colors = {
  recruiter: "#f5bb71",
  explorer: "#ac95ff",
  engineer: "#55d8eb",
};
