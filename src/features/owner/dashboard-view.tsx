import {
  ArrowDownRight,
  ChevronLeft,
  ChevronRight,
  Clock3,
  MessageSquareText,
  MousePointerClick,
  UsersRound,
} from "lucide-react";
import {
  PAGE_SIZE,
  type contactInbox,
  type Dashboard,
  type Filters,
  type Metric,
} from "@mystify/insights/dashboard";
import { getProject } from "@/data/registry/store";
import { projectLabel } from "@/features/projects/portfolio";
import {
  average,
  colors,
  daily,
  duration,
  link,
  modes,
  prettyDay,
} from "./model";
import { Rankings, Traffic, Returns } from "./charts";
import { WeeklyComparison } from "./weekly-comparison";
import { NoteControls } from "./note-controls";
import { CsvLink } from "./csv-link";
import { Refresh } from "./actions";
import s from "./owner.module.css";

function ModeTime({
  metrics,
  total,
  days,
}: {
  metrics: Metric[];
  total: number;
  days: number;
}) {
  const rows = modes
    .map((mode) => ({
      mode,
      row: metrics.find((m) => m.dimension === "mode" && m.label === mode),
    }))
    .sort((a, b) => (b.row?.ms ?? 0) - (a.row?.ms ?? 0));
  let offset = 0;
  return (
    <section className={s.card}>
      <div className={s.row}>
        <h2>Time by mode</h2>
        <CsvLink kind="modes" days={days} />
      </div>
      <div className={s.donut}>
        <svg aria-hidden="true" viewBox="0 0 120 120">
          <circle
            cx="60"
            cy="60"
            r="53"
            stroke="#292d3b"
            strokeWidth="10"
            fill="none"
          />
          {rows.map(({ mode, row }) => {
            if (!row || !total) return null;
            const fraction = (100 * row.ms) / total;
            const start = offset;
            offset += fraction;
            return (
              <circle
                key={mode}
                cx="60"
                cy="60"
                r="53"
                pathLength="100"
                fill="none"
                stroke={colors[mode]}
                strokeWidth="10"
                strokeDasharray={
                  Math.max(0, fraction - (fraction < 100 ? 0.7 : 0)) + " 100"
                }
                strokeDashoffset={-start}
              />
            );
          })}
        </svg>
        <div>
          <strong>{total ? duration(total) : "—"}</strong>
          <span>Total time</span>
        </div>
      </div>
      {rows.map(({ mode, row }) => (
        <div className={s.mode} key={mode}>
          <span>
            <i style={{ background: colors[mode] }} />
            {mode}
          </span>
          <span>{row ? duration(row.ms) : "—"}</span>
          <strong>
            {row && total ? ((100 * row.ms) / total).toFixed(1) + "%" : "—"}
          </strong>
        </div>
      ))}
    </section>
  );
}

function Inbox({
  report,
  selection,
}: {
  report: Dashboard;
  selection: Filters;
}) {
  const { page, category } = selection;
  const pages = Math.ceil(report.totalNotes / PAGE_SIZE);
  const categories = ["all", "suggestion", "problem", "other"] as const;
  return (
    <section className={s.card} id="inbox">
      <div className={s.row}>
        <h2>Visitor feedback · {report.unread} unread</h2>
        <span className={s.muted}>{report.totalNotes} · Last 90 days</span>
        <CsvLink
          kind="feedback"
          category={category}
          status={selection.status}
        />
      </div>
      <nav className={s.chips} aria-label="Feedback status">
        {(["inbox", "unread", "reviewed", "archived"] as const).map(
          (status) => (
            <a
              key={status}
              href={link({ ...selection, status, page: 1 }) + "#inbox"}
              aria-current={selection.status === status ? "true" : undefined}
            >
              {status}
            </a>
          ),
        )}
      </nav>
      <nav className={s.chips} aria-label="Feedback category">
        {categories.map((c) => (
          <a
            key={c}
            href={link({ ...selection, category: c, page: 1 }) + "#inbox"}
            aria-current={category === c ? "true" : undefined}
          >
            {c === "all" ? "All" : c}
          </a>
        ))}
      </nav>
      {report.notes.length ? (
        report.notes.map((note) => (
          <article key={note.id} className={s.note}>
            <div>
              <span data-kind={note.category}>{note.category}</span>
              <span>{note.mode}</span>
              <time dateTime={note.at}>
                {prettyDay(note.at)} ·{" "}
                {new Date(note.at).toISOString().slice(11, 16)} UTC
              </time>
            </div>
            <p dir="auto">{note.message}</p>
            <NoteControls id={note.id} status={note.status} />
          </article>
        ))
      ) : (
        <div className={s.empty}>
          {page > 1
            ? "No more messages."
            : "No feedback matches these filters."}
        </div>
      )}
      {pages > 1 || page > 1 ? (
        <nav className={s.pager} aria-label="Feedback pages">
          {page > 1 ? (
            <a
              href={
                link({
                  ...selection,
                  page: Math.min(page - 1, Math.max(1, pages)),
                }) + "#inbox"
              }
            >
              <ChevronLeft size={15} /> Newer
            </a>
          ) : (
            <span />
          )}
          {page <= pages && (
            <span>
              {page} of {pages}
            </span>
          )}
          {page < pages ? (
            <a href={link({ ...selection, page: page + 1 }) + "#inbox"}>
              Older <ChevronRight size={15} />
            </a>
          ) : (
            <span />
          )}
        </nav>
      ) : null}
    </section>
  );
}

type Contacts = Awaited<ReturnType<typeof contactInbox>>;
function ContactInbox({
  data,
  selection,
}: {
  data: Contacts | null;
  selection: Filters;
}) {
  const url = (status: Filters["status"], page: number) =>
    link(selection) +
    "&contactStatus=" +
    status +
    "&contactPage=" +
    page +
    "#contacts";
  return (
    <section id="contacts" className={s.card} aria-label="Contact inbox">
      <div className={s.row}>
        <h2>Contact messages{data && " · " + data.unread + " unread"}</h2>
        <span className={s.muted}>Private · Last 90 days</span>
      </div>
      {!data ? (
        <p role="alert">
          Contact messages are unavailable. Refresh to try again.
        </p>
      ) : (
        <>
          <nav className={s.chips} aria-label="Contact status">
            {(["inbox", "unread", "reviewed", "archived"] as const).map((v) => (
              <a
                key={v}
                href={url(v, 1)}
                aria-current={data.status === v ? "page" : undefined}
              >
                {v}
              </a>
            ))}
          </nav>
          {data.items.length === 0 && (
            <p className={s.empty}>No contact messages in this view.</p>
          )}
          {data.items.map((m) => (
            <article className={s.note} key={m.id}>
              <div>
                <strong dir="auto">{m.name}</strong>
                <time dateTime={m.at.toISOString()}>
                  {prettyDay(m.at.toISOString())} ·{" "}
                  {m.at.toISOString().slice(11, 16)} UTC
                </time>
              </div>
              <a
                href={
                  "mailto:" + encodeURIComponent(m.email).replace("%40", "@")
                }
              >
                {m.email}
              </a>
              <p dir="auto">{m.message}</p>
              <NoteControls contact id={m.id} status={m.status} />
            </article>
          ))}
          {(data.page > 1 || data.more) && (
            <nav className={s.pager} aria-label="Contact pages">
              {data.page > 1 && (
                <a href={url(data.status, data.page - 1)}>Previous</a>
              )}
              <span>Page {data.page}</span>
              {data.more && <a href={url(data.status, data.page + 1)}>Next</a>}
            </nav>
          )}
        </>
      )}
    </section>
  );
}
export function DashboardView({
  contacts,
  report,
  selection,
}: {
  contacts?: Contacts | null;
  report: Dashboard;
  selection: Filters;
}) {
  const overview = report.metrics.find((m) => m.dimension === "overview");
  const points = daily(report, selection.days);
  const cards = [
    { title: "Visits", value: overview?.visits ?? 0, icon: MousePointerClick },
    {
      title: "Unique browsers",
      value: overview?.browsers ?? 0,
      icon: UsersRound,
    },
    { title: "Avg. active time", value: average(overview), icon: Clock3 },
    { title: "Feedback", value: report.periodNotes, icon: MessageSquareText },
  ];
  const rankings = report.metrics
    .filter((m) =>
      ["surface", "mode_surface", "project", "mode_project"].includes(
        m.dimension,
      ),
    )
    .map((row) => {
      if (row.dimension !== "project" && row.dimension !== "mode_project")
        return row;
      const id =
        row.dimension === "project"
          ? row.label
          : row.label.slice(row.label.indexOf("/") + 1);
      const project = getProject(id);
      return { ...row, projectName: project ? projectLabel(project) : id };
    });
  return (
    <div className={s.wrap}>
      <div className={s.heading}>
        <div>
          <h1>Visitor overview</h1>
          {contacts !== undefined && (
            <a className={s.back} href="#contacts">
              Contact inbox{contacts && " · " + contacts.unread + " unread"}
            </a>
          )}
          <p>
            {prettyDay(report.start)} – {prettyDay(report.end)} · UTC · Measured
            activity
          </p>
        </div>
        <div className={s.tools}>
          <nav aria-label="Analytics period" className={s.tabs}>
            {([7, 14, 30] as const).map((days) => (
              <a
                key={days}
                href={link({ ...selection, days })}
                aria-current={selection.days === days ? "true" : undefined}
              >
                {days}D
              </a>
            ))}
          </nav>
          <CsvLink kind="analytics" days={selection.days} />
          <Refresh />
        </div>
      </div>
      <div className={s.stats}>
        {cards.map(({ title, value, icon: Icon }, index) => (
          <div className={s.card} key={title}>
            <div>
              <Icon size={17} />
              {title}
            </div>
            <strong>
              {typeof value === "number"
                ? value.toLocaleString("en-US")
                : value}
            </strong>
            {index === 3 && (
              <a href="#inbox" aria-label="View feedback inbox">
                <ArrowDownRight size={19} />
              </a>
            )}
          </div>
        ))}
      </div>
      <div className={s.chartGrid}>
        <Traffic points={points} />
        <ModeTime
          days={selection.days}
          metrics={report.metrics}
          total={overview?.ms ?? 0}
        />
      </div>
      <Returns
        points={points}
        browsers={overview?.browsers ?? 0}
        returning={overview?.returningBrowsers ?? 0}
      />
      <WeeklyComparison weeks={report.weeks} />
      <div className={s.bottom}>
        <Rankings days={selection.days} rows={rankings} />
        <Inbox report={report} selection={selection} />
      </div>
      {contacts !== undefined && (
        <ContactInbox data={contacts} selection={selection} />
      )}
      <footer>
        Visits restart after 30 minutes of inactivity. A browser may appear on
        multiple days. Feedback works without analytics consent.
      </footer>
    </div>
  );
}
