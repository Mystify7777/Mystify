import type { Week } from "@mystify/insights/dashboard";
import { duration, prettyDay } from "./model";
import s from "./owner.module.css";

function change(now: number | null, prior: number | null, rate: boolean) {
  if (now === null || prior === null) return "—";
  if (now === prior) return "No change";
  if (!rate && !prior) return "From zero";
  const delta = rate ? now - prior : ((now - prior) * 100) / prior;
  const amount = Math.abs(delta);
  return (
    (delta > 0 ? "↑ " : "↓ ") +
    (amount < 0.05 ? "<0.1" : amount.toFixed(1)) +
    (rate ? " pp" : "%")
  );
}

function values(w: Week) {
  return [
    w.visits,
    w.browsers,
    w.visits ? w.ms / w.visits : null,
    w.browsers ? (100 * w.returningBrowsers) / w.browsers : null,
    w.feedback,
  ];
}
function format(value: number | null, index: number) {
  if (value === null) return "—";
  if (index === 2) return duration(value);
  if (index === 3) return value.toFixed(1) + "%";
  return value.toLocaleString("en-US");
}
function dates(w: Week) {
  return prettyDay(w.start) + " – " + prettyDay(w.end);
}

export function WeeklyComparison({ weeks }: { weeks: Week[] }) {
  const [current, previous] = weeks;
  if (!current || !previous) return null;
  const recent = values(current),
    prior = values(previous);
  return (
    <section className={s.card + " " + s.weekly} aria-label="Week over week">
      <div className={s.row}>
        <h2>Week over week</h2>
        <span className={s.muted}>Last 14 complete days · UTC</span>
      </div>
      <table>
        <thead>
          <tr>
            <th scope="col">Metric</th>
            <th scope="col">{dates(previous)}</th>
            <th scope="col">{dates(current)}</th>
            <th scope="col">Change</th>
          </tr>
        </thead>
        <tbody>
          {[
            "Visits",
            "Unique browsers",
            "Avg. active time",
            "Return rate",
            "Feedback",
          ].map((label, i) => {
            const delta = change(recent[i], prior[i], i === 3);
            return (
              <tr key={label}>
                <th scope="row">{label}</th>
                <td>{format(prior[i], i)}</td>
                <td>{format(recent[i], i)}</td>
                <td data-direction={delta[0]}>{delta}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className={s.muted}>
        Return rate changes are in percentage points (pp). A dash means there
        were no visits to calculate an average or rate. Weeks with partial
        tracking can undercount activity.
      </p>
    </section>
  );
}
