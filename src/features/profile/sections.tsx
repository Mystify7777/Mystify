import type { ReactNode } from "react";
import { JourneyLink } from "@/features/profile/journey-link";
import { PROFILE_ACCENT } from "@/features/profile/accent";
import type {
  ProfileFocus,
  ProfileSection,
  Provenance,
} from "@/features/profile/view-model";
import type { ObservatoryMode } from "@/lib/observatory-mode";

const EYEBROW =
  "font-mono text-[11px] uppercase tracking-[0.2em] text-observatory-muted";
const CARD = "rounded-2xl border border-white/10 p-4";

export function ProvenanceTag({ provenance }: { provenance?: Provenance }) {
  if (!provenance) return null;
  return (
    <span
      data-provenance={provenance.kind}
      className="mt-1 block font-mono text-[10px] text-observatory-muted"
    >
      {provenance.kind} · {provenance.ref}
    </span>
  );
}

function Block({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: ReactNode;
}) {
  const headingId = `profile-${id}`;
  return (
    <section data-section={id} aria-labelledby={headingId} className={CARD}>
      <h3 id={headingId} className={EYEBROW}>
        {title}
      </h3>
      <div className="mt-4 space-y-4">{children}</div>
    </section>
  );
}

function Subheading({ children }: { children: ReactNode }) {
  return (
    <h4 className="text-sm font-medium text-observatory-ink">{children}</h4>
  );
}

export function FocusPanel({
  focus,
  mode,
}: {
  focus: ProfileFocus;
  mode: ObservatoryMode;
}) {
  const accent = PROFILE_ACCENT[mode];

  return (
    <section
      data-focus={focus.kind}
      data-focus-id={focus.projectId}
      aria-label="Linked context"
      className={`rounded-2xl border ${accent.border} bg-white/[0.02] p-4`}
    >
      <p className={`${EYEBROW} ${accent.text}`}>In this project</p>
      <p className="mt-2 text-base font-medium text-observatory-ink">
        {focus.name}
      </p>
      <div className="mt-3 space-y-2 text-sm leading-6 text-observatory-muted">
        {focus.engineeringIdentity ? (
          <p>
            Engineering identity:{" "}
            <span className="text-observatory-ink">
              {focus.engineeringIdentity}
            </span>
          </p>
        ) : null}
        {focus.scope ? (
          <p>
            Scope: {focus.scope.level} ({focus.scope.concern})
          </p>
        ) : null}
        {focus.lessons.length > 0 ? (
          <ul className="space-y-1">
            {focus.lessons.map((lesson) => (
              <li key={lesson.id} className="text-observatory-ink">
                {lesson.text}
                <ProvenanceTag provenance={lesson.provenance} />
              </li>
            ))}
          </ul>
        ) : (
          <p>No working lesson has been recorded for this project.</p>
        )}
      </div>
    </section>
  );
}

export function SectionBody({
  section,
  mode,
}: {
  section: ProfileSection;
  mode: ObservatoryMode;
}) {
  const accent = PROFILE_ACCENT[mode];
  // Explorer reads like a resume: plain section names, no framing sentences.
  // Facts and provenance are unchanged; only the labels differ.
  const plain = mode === "explorer";

  switch (section.id) {
    case "principles":
      return (
        <Block
          id="principles"
          title={plain ? "How I work" : "Engineering identity"}
        >
          <div>
            <p
              data-identity-status={section.identity.status}
              className={`text-base font-medium ${accent.text}`}
            >
              {section.identity.name}
            </p>
            <p className="mt-1 text-xs leading-5 text-observatory-muted">
              {section.identity.note}
            </p>
            <ProvenanceTag provenance={section.identity.provenance} />
            <p
              data-distinction
              className="mt-3 text-sm leading-6 text-observatory-ink"
            >
              {section.distinction.text}
              <ProvenanceTag provenance={section.distinction.provenance} />
            </p>
            <p className="mt-3 text-sm leading-6 text-observatory-muted">
              {plain
                ? "In practice, it keeps these apart:"
                : "As the owner describes it, it keeps these apart:"}
            </p>
            <ul className="mt-2 space-y-1 text-sm leading-6 text-observatory-ink">
              {section.separations.map((separation) => (
                <li key={separation.id}>
                  {separation.text}
                  <ProvenanceTag provenance={separation.provenance} />
                </li>
              ))}
            </ul>
          </div>
          <div>
            <Subheading>
              {plain
                ? "What I learned from the projects"
                : "What the work taught"}
            </Subheading>
            <ul className="mt-2 space-y-2 text-sm leading-6 text-observatory-ink">
              {section.lessons.map((lesson) => (
                <li key={lesson.id}>
                  {lesson.text}
                  <ProvenanceTag provenance={lesson.provenance} />
                </li>
              ))}
            </ul>
          </div>
        </Block>
      );

    case "journey":
      return <JourneyLink mode={mode} />;

    case "direction":
      return (
        <Block
          id="direction"
          title={plain ? "Working on now" : "Where the work is now"}
        >
          <DirectionList heading="Active" items={section.active} />
          {section.planned.length > 0 ? (
            <DirectionList heading="Planned" items={section.planned} />
          ) : null}
        </Block>
      );

    case "progression":
      return (
        <Block
          id="progression"
          title={plain ? "Projects over time" : "How the work progressed"}
        >
          {section.chains.map((chain) => (
            <div key={chain.name}>
              <Subheading>
                {plain
                  ? `${chain.name} versions`
                  : `${chain.name}, version by version`}
              </Subheading>
              <ol className="mt-2 space-y-2 text-sm leading-6">
                {chain.versions.map((version) => (
                  <li key={version.id} data-project-id={version.id}>
                    <span className="text-observatory-ink">{version.name}</span>{" "}
                    <span className="font-mono text-[11px] text-observatory-muted">
                      {version.status}
                    </span>
                    <span className="block text-observatory-muted">
                      {version.summary}
                    </span>
                    <ProvenanceTag provenance={version.provenance} />
                  </li>
                ))}
              </ol>
            </div>
          ))}
          <div>
            <Subheading>Scope progression</Subheading>
            <p className="mt-1 text-xs leading-5 text-observatory-muted">
              {plain
                ? "What each project focused on, smallest scope first."
                : "The concern each project was about, in order of scope."}
            </p>
            <ol className="mt-2 space-y-2 text-sm leading-6">
              {section.scope.map((step) => (
                <li key={step.id}>
                  <span className="text-observatory-ink">{step.level}</span>
                  <span className="text-observatory-muted">
                    {" "}
                    · {step.concern} · {step.projectName}
                  </span>
                  <ProvenanceTag provenance={step.provenance} />
                </li>
              ))}
            </ol>
          </div>
          {section.candidates.map((candidate) => (
            <div key={candidate.id} data-candidate={candidate.id}>
              <Subheading>
                {plain ? "Pattern in progress" : "Candidate pattern"}{" "}
                <span className="font-mono text-[11px] text-observatory-muted">
                  not yet in the registry
                </span>
              </Subheading>
              <p className="mt-1 text-sm text-observatory-ink">
                {candidate.name}
              </p>
              <p className="mt-1 text-sm leading-6 text-observatory-muted">
                {candidate.note}
              </p>
              <ProvenanceTag provenance={candidate.provenance} />
            </div>
          ))}
        </Block>
      );

    case "contributions":
      return (
        <Block id="contributions" title="Open source & community">
          <ul className="space-y-1 text-sm leading-6 text-observatory-ink">
            {section.items.map((item) => (
              <li key={item.id} data-contribution={item.id}>
                {item.href ? (
                  <a
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline-offset-2 hover:underline"
                  >
                    {item.label}
                  </a>
                ) : (
                  item.label
                )}
                <span className="text-observatory-muted">
                  {" "}
                  ·{" "}
                  {item.kind === "open-source"
                    ? "open source"
                    : "community program"}
                  {item.since ? ` · since ${item.since}` : ""}
                </span>
                <ProvenanceTag provenance={item.provenance} />
              </li>
            ))}
          </ul>
        </Block>
      );

    case "recognition":
      return (
        <Block id="recognition" title="Recognition">
          <ul className="space-y-1 text-sm leading-6 text-observatory-ink">
            {section.items.map((item) => (
              <li key={item.id}>
                {item.label}
                {item.since ? (
                  <span className="text-observatory-muted">
                    {" "}
                    · since {item.since}
                  </span>
                ) : null}
                <ProvenanceTag provenance={item.provenance} />
              </li>
            ))}
          </ul>
        </Block>
      );

    case "links":
      return (
        <Block id="links" title={plain ? "Links" : "Elsewhere"}>
          <ul className="flex flex-wrap gap-3">
            {section.links.map((link) => (
              <li key={link.id}>
                <a
                  href={link.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-xl border border-white/10 px-4 py-2 font-mono text-xs text-observatory-muted transition duration-observatory hover:bg-white/5 hover:text-observatory-ink"
                >
                  {link.label}
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
                <ProvenanceTag provenance={link.provenance} />
              </li>
            ))}
          </ul>
        </Block>
      );

    case "node":
      return (
        <Block id="node" title="Profile node">
          <p className="text-sm text-observatory-ink">{section.kind}</p>
          <p className="text-xs leading-5 text-observatory-muted">
            {section.note}
          </p>
          <ul className="space-y-1 font-mono text-[11px] leading-5 text-observatory-muted">
            {section.references.map((reference) => (
              <li
                key={`${reference.kind}:${reference.id}`}
                data-reference={`${reference.kind}:${reference.id}`}
              >
                <span className="text-observatory-ink">{reference.kind}</span>{" "}
                {reference.id} · {reference.name} · via{" "}
                {reference.via.join(", ")}
              </li>
            ))}
          </ul>
        </Block>
      );
  }
}

function DirectionList({
  heading,
  items,
}: {
  heading: string;
  items: Extract<ProfileSection, { id: "direction" }>["active"];
}) {
  return (
    <div>
      <Subheading>{heading}</Subheading>
      <ul className="mt-2 space-y-2 text-sm leading-6">
        {items.map((item) => (
          <li key={item.id} data-project-id={item.id}>
            <span className="text-observatory-ink">{item.name}</span>
            {item.engineeringIdentity ? (
              <span className="text-observatory-muted">
                {" "}
                · {item.engineeringIdentity}
              </span>
            ) : null}
            <ProvenanceTag provenance={item.provenance} />
          </li>
        ))}
      </ul>
    </div>
  );
}
