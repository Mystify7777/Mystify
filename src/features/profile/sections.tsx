import { SocialIcon } from "@/components/shell/social-links";
import { useState, type CSSProperties, type ReactNode } from "react";
import { Collapse } from "@/components/motion/collapse";
import { TraceList } from "@/components/motion/profile-effects";
import { JourneyLink } from "@/features/profile/journey-link";
import { PROFILE_ACCENT } from "@/features/profile/accent";
import { provenanceLabel } from "@/features/profile/provenance-label";
import type {
  ProfileFocus,
  ProfileSection,
  Provenance,
} from "@/features/profile/view-model";
import type { ObservatoryMode } from "@/lib/observatory-mode";

const EYEBROW =
  "font-mono text-[11px] uppercase tracking-[0.2em] text-observatory-muted";

type SectionId = Exclude<ProfileSection["id"], "journey">;

/**
 * Each titled section's name in a mode. Explorer reads like a resume: plain
 * names, no framing sentences. Shared with the header's section index, so the
 * two can never disagree. The Journey link has no title of its own.
 */
export function sectionTitle(
  id: ProfileSection["id"],
  mode: ObservatoryMode,
): string | null {
  const plain = mode === "explorer";
  const titles: Record<SectionId, string> = {
    principles: plain ? "How I work" : "Engineering identity",
    direction: plain ? "Working on now" : "Where the work is now",
    progression: plain ? "Projects over time" : "How the work progressed",
    contributions: "Open source & community",
    recognition: "Recognition",
    links: plain ? "Links" : "Elsewhere",
    node: "Profile node",
  };
  return id === "journey" ? null : titles[id];
}

/** Small line icons, one per section. Decoration: always aria-hidden. */
function SectionIcon({ id }: { id: SectionId }) {
  const paths: Record<SectionId, string> = {
    principles:
      "M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6L3.3 9.3l6.1-.7L12 3z",
    direction: "M4 12h13m0 0l-5-5m5 5l-5 5M20 5v14",
    progression: "M4 19V9m6 10V5m6 14v-7m4 7H2",
    contributions:
      "M7 4v10m0 0a3 3 0 100 6 3 3 0 000-6zm10-4a3 3 0 100-6 3 3 0 000 6zm0 0c0 4-5 3-10 6",
    recognition:
      "M8 21h8m-4-4v4M7 4h10v4a5 5 0 01-10 0V4zM7 6H4v1a3 3 0 003 3m10-4h3v1a3 3 0 01-3 3",
    links:
      "M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1m1 8.7a4 4 0 01-5.7 0l-3-3a4 4 0 015.7-5.7l1 1",
    node: "M9 3v3M15 3v3M9 18v3M15 18v3M3 9h3M3 15h3M18 9h3M18 15h3M7 6h10v12H7V6zm3 3h4v6h-4V9z",
  };
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="h-4 w-4 fill-none stroke-current"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[id]} />
    </svg>
  );
}

export function ProvenanceTag({ provenance }: { provenance?: Provenance }) {
  if (!provenance) return null;
  return (
    <span
      data-provenance={provenance.kind}
      className="mt-1 block font-mono text-[10px] text-observatory-muted"
    >
      {provenanceLabel(provenance)}
    </span>
  );
}

function Block({
  id,
  mode,
  index,
  children,
}: {
  id: SectionId;
  mode: ObservatoryMode;
  index: number;
  children: ReactNode;
}) {
  const accent = PROFILE_ACCENT[mode];
  const headingId = `profile-${id}`;
  const bodyId = `${headingId}-body`;
  // Engineer reads the profile as a tree: every branch can be folded.
  const tree = mode === "engineer";
  const [open, setOpen] = useState(true);
  const title = (
    <>
      <span className={accent.text}>
        <SectionIcon id={id} />
      </span>
      {sectionTitle(id, mode)}
    </>
  );
  return (
    <section
      data-section={id}
      aria-labelledby={headingId}
      style={{ "--profile-i": index } as CSSProperties}
      className="profile-rise relative overflow-hidden rounded-2xl border border-white/10 bg-white/[0.025] p-4 pl-5 shadow-[0_1px_0_rgba(255,255,255,0.04)_inset] sm:p-5 sm:pl-6"
    >
      <span
        aria-hidden="true"
        className={`absolute inset-y-3 left-0 w-[3px] rounded-r-full ${accent.bar}`}
      />
      <h3 id={headingId} className={`${EYEBROW} flex items-center gap-2`}>
        {tree ? (
          <button
            type="button"
            aria-expanded={open}
            aria-controls={bodyId}
            onClick={() => setOpen((current) => !current)}
            className={`-m-1 flex items-center gap-2 rounded p-1 uppercase tracking-[0.2em] hover:text-observatory-ink focus-visible:outline focus-visible:outline-2 ${accent.focus} [@media(pointer:coarse)]:min-h-11`}
          >
            <span aria-hidden="true" className={`w-3 ${accent.text}`}>
              {open ? "▾" : "▸"}
            </span>
            {title}
          </button>
        ) : (
          title
        )}
      </h3>
      <Collapse id={bodyId} open={open} className="space-y-5 pt-4">
        {children}
      </Collapse>
    </section>
  );
}

/** A version chain: traced as you scroll in Explorer, a plain spine elsewhere. */
function ProgressionList({
  trace,
  border,
  line,
  children,
}: {
  trace: boolean;
  border: string;
  line: string;
  children: ReactNode;
}) {
  const className = "mt-3 space-y-4 pl-5 text-sm leading-6";
  const still = `border-l ${border}`;
  return trace ? (
    <TraceList className={className} stillClass={still} lineClass={line}>
      {children}
    </TraceList>
  ) : (
    <ol className={`relative ${still} ${className}`}>{children}</ol>
  );
}

function Subheading({ children }: { children: ReactNode }) {
  return (
    <h4 className="text-sm font-medium tracking-tight text-observatory-ink">
      {children}
    </h4>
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
      className={`profile-rise relative overflow-hidden rounded-2xl border ${accent.border} p-4 ${accent.wash}`}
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
  index = 0,
}: {
  section: ProfileSection;
  mode: ObservatoryMode;
  /** Position in the page, to stagger the entrance. */
  index?: number;
}) {
  const accent = PROFILE_ACCENT[mode];
  // Explorer reads like a resume: plain section names, no framing sentences.
  // Facts and provenance are unchanged; only the labels differ.
  const plain = mode === "explorer";

  switch (section.id) {
    case "principles":
      return (
        <Block id="principles" mode={mode} index={index}>
          <div>
            <p
              data-identity-status={section.identity.status}
              className={`w-fit bg-gradient-to-r bg-clip-text text-xl font-medium tracking-tight text-transparent ${accent.gradient}`}
            >
              {section.identity.name}
            </p>
            <p className="mt-1 text-xs leading-5 text-observatory-muted">
              {section.identity.note}
            </p>
            <ProvenanceTag provenance={section.identity.provenance} />
            <p
              data-distinction
              className={`mt-4 border-l-2 ${accent.border} pl-4 text-sm leading-6 text-observatory-ink`}
            >
              {section.distinction.text}
              <ProvenanceTag provenance={section.distinction.provenance} />
            </p>
            <p className="mt-4 text-sm leading-6 text-observatory-muted">
              {plain
                ? "In practice, it keeps these apart:"
                : "As the owner describes it, it keeps these apart:"}
            </p>
            <ul className="mt-2 grid gap-2 text-sm leading-6 text-observatory-ink sm:grid-cols-2">
              {section.separations.map((separation) => (
                <li
                  key={separation.id}
                  className={`relative rounded-xl border border-white/10 bg-black/20 px-3 py-2 pl-8 before:absolute before:left-3 before:top-[0.95rem] before:h-1.5 before:w-1.5 before:rounded-full before:content-[''] ${accent.beforeDot}`}
                >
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
            <ul className="mt-3 grid gap-2 text-sm leading-6 text-observatory-ink [counter-reset:lesson] sm:grid-cols-2">
              {section.lessons.map((lesson) => (
                <li
                  key={lesson.id}
                  className={`relative rounded-xl border border-white/10 bg-black/20 p-3 pt-8 [counter-increment:lesson] before:absolute before:left-3 before:top-2.5 before:font-mono before:text-[11px] before:tracking-[0.2em] before:content-[counter(lesson,decimal-leading-zero)] ${accent.beforeText}`}
                >
                  <span className="block text-observatory-ink">
                    {lesson.text}
                  </span>
                  <ProvenanceTag provenance={lesson.provenance} />
                </li>
              ))}
            </ul>
          </div>
        </Block>
      );

    case "journey":
      return <JourneyLink />;

    case "direction":
      return (
        <Block id="direction" mode={mode} index={index}>
          <DirectionList
            heading="Active"
            items={section.active}
            mode={mode}
            live
          />
          {section.planned.length > 0 ? (
            <DirectionList
              heading="Planned"
              items={section.planned}
              mode={mode}
            />
          ) : null}
        </Block>
      );

    case "progression":
      return (
        <Block id="progression" mode={mode} index={index}>
          {section.chains.map((chain) => (
            <div key={chain.name}>
              <Subheading>
                {plain
                  ? `${chain.name} versions`
                  : `${chain.name}, version by version`}
              </Subheading>
              <ProgressionList
                trace={plain}
                border={accent.border}
                line={accent.bar}
              >
                {chain.versions.map((version) => (
                  <li
                    key={version.id}
                    data-project-id={version.id}
                    className="relative"
                  >
                    <span
                      aria-hidden="true"
                      className={`absolute -left-[1.62rem] top-2 h-2.5 w-2.5 rounded-full ring-4 ring-observatory-panel ${accent.dot}`}
                    />
                    <span className="text-observatory-ink">{version.name}</span>{" "}
                    <span
                      className={`rounded-full border px-2 py-0.5 font-mono text-[10px] ${accent.chip}`}
                    >
                      {version.status}
                    </span>
                    <span className="mt-0.5 block text-observatory-muted">
                      {version.summary}
                    </span>
                    <ProvenanceTag provenance={version.provenance} />
                  </li>
                ))}
              </ProgressionList>
            </div>
          ))}
          <div>
            <Subheading>Scope progression</Subheading>
            <p className="mt-1 text-xs leading-5 text-observatory-muted">
              {plain
                ? "What each project focused on, smallest scope first."
                : "The concern each project was about, in order of scope."}
            </p>
            <ol className="mt-3 grid gap-2 text-sm leading-6 [counter-reset:step]">
              {section.scope.map((step) => (
                <li
                  key={step.id}
                  className="relative rounded-xl border border-white/10 bg-black/20 py-2 pl-12 pr-3 [counter-increment:step] before:absolute before:left-3 before:top-2.5 before:font-mono before:text-[11px] before:tracking-[0.2em] before:content-[counter(step,decimal-leading-zero)] before:text-observatory-muted"
                >
                  <span className={accent.text}>{step.level}</span>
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
            <div
              key={candidate.id}
              data-candidate={candidate.id}
              className={`rounded-xl border border-dashed ${accent.border} p-3`}
            >
              <Subheading>
                {plain ? "Pattern in progress" : "Candidate pattern"}{" "}
                <span className="font-mono text-[11px] text-observatory-muted">
                  not yet in the registry
                </span>
              </Subheading>
              <p className={`mt-1 text-sm ${accent.text}`}>{candidate.name}</p>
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
        <Block id="contributions" mode={mode} index={index}>
          <ul className="grid gap-2 text-sm leading-6 text-observatory-ink">
            {section.items.map((item) => (
              <li
                key={item.id}
                data-contribution={item.id}
                className="rounded-xl border border-white/10 bg-black/20 p-3"
              >
                <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  {item.href ? (
                    <a
                      href={item.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`font-medium underline-offset-2 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 ${accent.focus}`}
                    >
                      {item.label}
                    </a>
                  ) : (
                    <span className="font-medium">{item.label}</span>
                  )}
                  <span
                    className={`rounded-full border px-2 py-0.5 font-mono text-[10px] ${accent.chip}`}
                  >
                    {item.kind === "open-source"
                      ? "open source"
                      : "community program"}
                  </span>
                  {item.since ? (
                    <span className="font-mono text-[11px] text-observatory-muted">
                      since {item.since}
                    </span>
                  ) : null}
                </span>
                <ProvenanceTag provenance={item.provenance} />
              </li>
            ))}
          </ul>
        </Block>
      );

    case "recognition":
      return (
        <Block id="recognition" mode={mode} index={index}>
          <ul className="grid gap-2 text-sm leading-6 text-observatory-ink sm:grid-cols-2">
            {section.items.map((item) => (
              <li
                key={item.id}
                className={`relative overflow-hidden rounded-xl border ${accent.border} p-3 ${accent.wash}`}
              >
                <span className="block font-medium">{item.label}</span>
                {item.since ? (
                  <span className="font-mono text-[11px] text-observatory-muted">
                    since {item.since}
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
        <Block id="links" mode={mode} index={index}>
          <ul className="flex flex-wrap gap-3">
            {section.links.map((link) => (
              <li key={link.id}>
                <a
                  href={link.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`group inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-2 font-mono text-xs text-observatory-ink transition duration-observatory hover:-translate-y-px hover:bg-white/10 motion-reduce:transition-none motion-reduce:hover:translate-y-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 ${accent.focus}`}
                >
                  <SocialIcon id={link.id} />
                  {link.label}
                  <span
                    aria-hidden="true"
                    className={`transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none ${accent.text}`}
                  >
                    ↗
                  </span>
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
        <Block id="node" mode={mode} index={index}>
          <p className={`text-sm font-medium ${accent.text}`}>{section.kind}</p>
          <p className="text-xs leading-5 text-observatory-muted">
            {section.note}
          </p>
          <ul className="space-y-1 rounded-xl border border-white/10 bg-black/30 p-3 font-mono text-[11px] leading-5 text-observatory-muted">
            {section.references.map((reference) => (
              <li
                key={`${reference.kind}:${reference.id}`}
                data-reference={`${reference.kind}:${reference.id}`}
              >
                <span className={accent.text}>{reference.kind}</span>{" "}
                {reference.id} · {reference.name} ·{" "}
                <span data-via>via {reference.via.join(", ")}</span>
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
  mode,
  live = false,
}: {
  heading: string;
  items: Extract<ProfileSection, { id: "direction" }>["active"];
  mode: ObservatoryMode;
  /** Active work gets a solid marker; planned work a hollow one. */
  live?: boolean;
}) {
  const accent = PROFILE_ACCENT[mode];
  return (
    <div>
      <Subheading>{heading}</Subheading>
      <ul className="mt-3 grid gap-2 text-sm leading-6">
        {items.map((item) => (
          <li
            key={item.id}
            data-project-id={item.id}
            className="relative rounded-xl border border-white/10 bg-black/20 py-2 pl-8 pr-3"
          >
            <span
              aria-hidden="true"
              className={`absolute left-3 top-[0.85rem] h-2 w-2 rounded-full ${
                live ? accent.dot : `border ${accent.border}`
              }`}
            />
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
