import type { Basis, Entry } from "./model";

const tone = (basis: Basis) =>
  basis === "Observed" || basis === "Verified implementation"
    ? "text-observatory-cyan"
    : "text-observatory-muted";

/**
 * One record. Recorded fields are shown; the ones the record leaves empty are
 * folded into a single line a person can open. All of it stays in the page.
 */
export function EntryCard({ entry }: { entry: Entry }) {
  const recorded = entry.fields.filter(([, value]) => value);
  const missing = entry.fields.filter(([, value]) => !value);
  return (
    <article
      data-entry={entry.id}
      data-basis={entry.bases.join(", ")}
      className="rounded-observatory bg-observatory-panel p-4"
    >
      <p className="flex flex-wrap gap-x-3 text-xs">
        {entry.bases.map((basis) => (
          <span key={basis} className={tone(basis)}>
            {basis}
          </span>
        ))}
      </p>
      <h3 className="font-medium">{entry.title}</h3>
      {recorded.length > 0 && (
        <dl className="mt-2 grid gap-x-4 gap-y-1 text-sm sm:grid-cols-[12rem_1fr]">
          {recorded.map(([label, value]) => (
            <div key={label} className="contents" data-field={label}>
              <dt className="text-observatory-muted">{label}</dt>
              <dd className="min-w-0 [overflow-wrap:anywhere]">{value}</dd>
            </div>
          ))}
        </dl>
      )}
      {missing.length > 0 && (
        <details className="mt-2 text-sm" data-not-recorded={missing.length}>
          <summary className="cursor-pointer text-observatory-muted">
            {missing.length} not recorded
          </summary>
          <ul className="mt-1 list-disc pl-5 text-observatory-muted">
            {missing.map(([label]) => (
              <li key={label} data-field={label}>
                {label}: <em>Not recorded</em>
              </li>
            ))}
          </ul>
        </details>
      )}
    </article>
  );
}
