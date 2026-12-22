"use client";
import { CsvLink } from "./csv-link";
import { useState } from "react";
import type { Metric } from "@mystify/insights/dashboard";
import { average, duration, prettyDay, modes, type daily } from "./model";
import s from "./owner.module.css";

export function Traffic({ points }: { points: ReturnType<typeof daily> }) {
  const [focus, setFocus] = useState<number | null>(null);
  const max = Math.max(
    4,
    Math.ceil(Math.max(...points.map((p) => p.visits)) / 4) * 4,
  );
  const x = (i: number) => (i * 600) / (points.length - 1);
  const y = (v: number) => 160 - (160 * v) / max;
  const curve = (key: "visits" | "browsers") =>
    points
      .map((p, i) => (i === 0 ? "M" : "L") + x(i) + "," + y(p[key]))
      .join(" ");
  const point = focus === null ? null : points[focus];

  return (
    <section className={s.card}>
      <div className={s.row}>
        <h2>Daily traffic</h2>
        <div className={s.legend}>
          <span>
            <i />
            Visits
          </span>
          <span>
            <i />
            Unique browsers
          </span>
        </div>
      </div>
      {points.some((p) => p.visits) ? (
        <div className={s.chart}>
          {[0, 1, 2, 3, 4].map((tick) => (
            <div className={s.tick} style={{ top: tick * 25 + "%" }} key={tick}>
              <span>{(max * (4 - tick)) / 4}</span>
            </div>
          ))}
          <svg
            viewBox="0 0 600 160"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="traffic" x1="0" y1="0" x2="0" y2="1">
                <stop stopColor="#b39aff" stopOpacity=".28" />
                <stop offset="1" stopColor="#b39aff" stopOpacity="0" />
              </linearGradient>
            </defs>
            <path
              d={curve("visits") + " L600,160 L0,160Z"}
              fill="url(#traffic)"
            />
            <path
              d={curve("visits")}
              fill="none"
              stroke="#b29aff"
              strokeWidth="2.5"
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
            />
            <path
              d={curve("browsers")}
              fill="none"
              stroke="#5ed7e9"
              strokeWidth="2"
              strokeDasharray="5 4"
              vectorEffect="non-scaling-stroke"
            />
          </svg>
          {points.map((p, i) => (
            <div
              key={p.date}
              className={s.point}
              style={{ left: x(i) / 6 + "%" }}
            >
              <button
                type="button"
                aria-label={
                  prettyDay(p.date) +
                  ", " +
                  p.visits +
                  " visits, " +
                  p.browsers +
                  " unique browsers, " +
                  duration(p.ms) +
                  " active"
                }
                style={{
                  width: 100 / (points.length - 1) + "cqw",
                  maxWidth: "44px",
                }}
                onMouseEnter={() => setFocus(i)}
                onMouseLeave={() => setFocus(null)}
                onFocus={() => setFocus(i)}
                onBlur={() => setFocus(null)}
                onClick={() => setFocus(i)}
              />
              {focus === i && <i style={{ top: y(p.visits) / 1.6 + "%" }} />}
              {(i === points.length - 1 ||
                (i % Math.ceil(points.length / 5) === 0 &&
                  points.length - 1 - i >= Math.ceil(points.length / 5))) && (
                <small>{prettyDay(p.date)}</small>
              )}
            </div>
          ))}
          {point && focus !== null && (
            <div
              className={s.tip}
              style={{ left: "clamp(78px," + x(focus) / 6 + "%,100% - 78px)" }}
            >
              <strong>{prettyDay(point.date)}</strong>
              <span>
                {point.visits} visits · {point.browsers} unique
              </span>
              <span>{duration(point.ms)} active</span>
            </div>
          )}
        </div>
      ) : (
        <div className={s.empty}>No opted-in visits in this period.</div>
      )}
    </section>
  );
}

type Ranking = Metric & { projectName?: string };

function Projects({ rows }: { rows: Ranking[] }) {
  return (
    <>
      <p className={s.muted}>
        Ranked by total active time. Repeat visits count visits after each
        browser’s first to that project in this selection.
      </p>
      <ol aria-label="Project engagement" className={s.projects}>
        {rows.map((row) => (
          <li key={row.label}>
            <div className={s.row}>
              <strong>{row.projectName}</strong>
              <span>{duration(row.ms)} active</span>
            </div>
            <div className={s.track}>
              <div style={{ width: (100 * row.ms) / rows[0].ms + "%" }} />
            </div>
            <dl>
              <div>
                <dt>Visits</dt>
                <dd>{row.visits}</dd>
              </div>
              <div>
                <dt>Unique browsers</dt>
                <dd>{row.browsers}</dd>
              </div>
              <div>
                <dt>Repeat visits</dt>
                <dd>{row.visits - row.browsers}</dd>
              </div>
              <div>
                <dt>Avg / visit</dt>
                <dd>{average(row)}</dd>
              </div>
            </dl>
          </li>
        ))}
      </ol>
    </>
  );
}

export function Rankings({ rows, days }: { rows: Ranking[]; days: number }) {
  const [tab, setTab] = useState<"surface" | "project">("surface");
  const [mode, setMode] = useState("all");
  const list =
    mode === "all"
      ? rows.filter((row) => row.dimension === tab)
      : rows
          .filter(
            (row) =>
              row.dimension === "mode_" + tab &&
              row.label.startsWith(mode + "/"),
          )
          .map((row) => ({ ...row, label: row.label.slice(mode.length + 1) }));
  return (
    <section className={s.card}>
      <div className={s.row}>
        <h2>Where time goes</h2>
        <div className={s.tabs}>
          {(["surface", "project"] as const).map((key) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              aria-pressed={tab === key}
            >
              {key === "surface" ? "Apps & views" : "Projects"}
            </button>
          ))}
        </div>
      </div>
      <div className={s.row}>
        <select
          className={s.select}
          aria-label={
            tab === "surface"
              ? "Filter apps by mode"
              : "Filter projects by mode"
          }
          value={mode}
          onChange={(e) => setMode(e.target.value)}
        >
          <option value="all">All modes</option>
          {modes.map((m) => (
            <option key={m} value={m}>
              {m[0].toUpperCase() + m.slice(1)}
            </option>
          ))}
        </select>
        <CsvLink
          kind={tab === "project" ? "projects" : "apps"}
          days={days}
          mode={mode}
        />
      </div>
      {list.length ? (
        tab === "project" ? (
          <Projects rows={list} />
        ) : (
          <table className={s.table}>
            <thead>
              <tr>
                <th>App or view</th>
                <th>Visits</th>
                <th>Active</th>
                <th>Avg / visit</th>
              </tr>
            </thead>
            <tbody>
              {list.map((row) => (
                <tr key={row.label}>
                  <th scope="row">
                    {row.label.replaceAll("-", " ")}
                    <div className={s.track}>
                      <div
                        style={{ width: (row.ms / list[0].ms) * 100 + "%" }}
                      />
                    </div>
                  </th>
                  <td>{row.visits}</td>
                  <td>{duration(row.ms)}</td>
                  <td>{average(row)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )
      ) : (
        <div className={s.empty}>No activity for this selection.</div>
      )}
    </section>
  );
}

export function Returns({
  points,
  browsers,
  returning,
}: {
  points: ReturnType<typeof daily>;
  browsers: number;
  returning: number;
}) {
  const [date, setDate] = useState<string>();
  const selected =
    points.find((p) => p.date === date) ?? points[points.length - 1];
  const peak = Math.max(1, ...points.map((p) => p.browsers));
  const rate = browsers ? ((returning / browsers) * 100).toFixed(1) + "%" : "—";
  return (
    <section
      className={s.card + " " + s.returns}
      aria-label="Returning browsers"
    >
      <div>
        <h2>Return rate</h2>
        <strong>{rate}</strong>
        <div className={s.legend}>
          <span>
            <i />
            {browsers - returning} new
          </span>
          <span>
            <i />
            {returning} returning
          </span>
        </div>
      </div>
      {browsers ? (
        <div>
          <div className={s.row}>
            <h2>Daily browser mix</h2>
            <span className={s.muted}>
              {prettyDay(selected.date)} ·{" "}
              {selected.browsers - selected.returningBrowsers} new ·{" "}
              {selected.returningBrowsers} returning
            </span>
          </div>
          <div className={s.bars}>
            {points.map((p) => {
              const fresh = p.browsers - p.returningBrowsers;
              const choose = () => setDate(p.date);
              return (
                <button
                  key={p.date}
                  type="button"
                  aria-pressed={p === selected}
                  aria-label={
                    prettyDay(p.date) +
                    ", " +
                    fresh +
                    " new, " +
                    p.returningBrowsers +
                    " returning"
                  }
                  onFocus={choose}
                  onMouseEnter={choose}
                  onClick={choose}
                >
                  <i style={{ height: (100 * fresh) / peak + "%" }} />
                  <i
                    style={{ height: (100 * p.returningBrowsers) / peak + "%" }}
                  />
                </button>
              );
            })}
          </div>
          <div className={s.row}>
            <small>{prettyDay(points[0].date)}</small>
            <small>{prettyDay(points[points.length - 1].date)}</small>
          </div>
        </div>
      ) : (
        <p className={s.muted}>
          Return rate appears after the first opted-in visit.
        </p>
      )}
      <p className={s.muted}>
        A browser counts as returning if it has activity on a second or later
        visit. The rate uses unique browsers in the selected period. Each day is
        counted separately. Only the last 30 days of history are available.
      </p>
    </section>
  );
}
