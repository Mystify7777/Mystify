import type { Ref } from "react";
import { getProject } from "@/data/registry/store";
import { projectLabel } from "@/features/projects/portfolio";
import { jsonForScript } from "../investigation/machine";
import { InvestigationPanel } from "../investigation/panel";
import { INVESTIGATIONS } from "../investigation/registry";
import { choice, focus } from "../styles";
import { THEMES, themesFor } from "./content";
import type { Theme } from "./types";

const labelOf = (projectId: string) => {
  const project = getProject(projectId);
  return project ? projectLabel(project) : projectId;
};

const link = `break-all text-observatory-cyan underline ${focus}`;

const GroupingNote = () => (
  <p className="text-xs text-observatory-muted">
    These groupings are one reading across the projects. No project declares
    them.
  </p>
);

export function ThemeIndex({
  headingRef,
  onSelect,
}: {
  headingRef?: Ref<HTMLHeadingElement>;
  onSelect: (themeId: string) => void;
}) {
  return (
    <section aria-label="Questions" className="space-y-3">
      <h3 ref={headingRef} tabIndex={-1} className={`font-medium ${focus}`}>
        Start with a question
      </h3>
      <ul className="space-y-2">
        {THEMES.map((theme) => (
          <li key={theme.id} className="grid">
            <button
              type="button"
              data-theme-entry={theme.id}
              onClick={() => onSelect(theme.id)}
              className={choice(false)}
            >
              <strong className="block text-base text-observatory-ink">
                {theme.question}
              </strong>
              {theme.examples.map((e) => labelOf(e.projectId)).join(", ")}
            </button>
          </li>
        ))}
      </ul>
      <GroupingNote />
    </section>
  );
}

export function ThemeDetail({
  theme,
  headingRef,
  onBack,
  onSelectTheme,
  onInspect,
  onOpenProject,
}: {
  theme: Theme;
  headingRef?: Ref<HTMLHeadingElement>;
  onBack: () => void;
  onSelectTheme: (themeId: string) => void;
  onInspect: (projectId: string) => void;
  onOpenProject?: (projectId: string) => void;
}) {
  return (
    <article
      aria-label={theme.question}
      data-theme-id={theme.id}
      className="space-y-4 text-sm"
    >
      <button type="button" onClick={onBack} className={choice(false)}>
        All questions
      </button>
      <div className="space-y-2">
        <h3
          ref={headingRef}
          tabIndex={-1}
          className={`text-xl font-semibold ${focus}`}
        >
          {theme.question}
        </h3>
        <p>{theme.context}</p>
        <p className="border-l-2 border-observatory-cyan pl-3 text-base">
          {theme.principle}
        </p>
        <p className="text-observatory-muted">{theme.reasoning}</p>
        <p className="text-xs text-observatory-muted">
          Authored explanation. What each project does, below, is verified in
          source at a pinned revision. None of it is an observed result.
        </p>
      </div>

      {theme.examples.map((example) => {
        const name = labelOf(example.projectId);
        const investigation = INVESTIGATIONS.find(
          (item) => item.id === example.investigationId,
        );
        const elsewhere = themesFor(example.projectId).filter(
          (item) => item.id !== theme.id,
        );
        return (
          <section
            key={example.id}
            aria-label={`${name}: ${example.heading}`}
            data-example={example.id}
            className="space-y-2 rounded-observatory bg-observatory-panel p-4"
          >
            <p className="text-xs text-observatory-muted">{name}</p>
            <h4 className="text-base font-medium">{example.heading}</h4>
            <p>{example.difference}</p>
            <p className="text-xs text-observatory-cyan">Verified in source</p>
            <ul className="list-disc space-y-1 pl-5">
              {example.points.map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>
            <p className="text-xs text-observatory-muted">Limits</p>
            <ul className="list-disc space-y-1 pl-5 text-observatory-muted">
              {example.limits.map((limit) => (
                <li key={limit}>{limit}</li>
              ))}
            </ul>
            <details>
              <summary className={`cursor-pointer ${focus}`}>
                Evidence at {example.revision.slice(0, 7)}
              </summary>
              <ul className="mt-1 space-y-1">
                {[...example.evidence, example.story].map((item) => (
                  <li key={item.href}>
                    <a
                      href={item.href}
                      target="_blank"
                      rel="noreferrer"
                      className={link}
                    >
                      {item.label}
                    </a>
                  </li>
                ))}
              </ul>
            </details>
            <div className="flex flex-wrap gap-2">
              {onOpenProject && (
                <button
                  type="button"
                  onClick={() => onOpenProject(example.projectId)}
                  className={choice(false)}
                >
                  Open {name} in Projects
                </button>
              )}
              <button
                type="button"
                onClick={() => onInspect(example.projectId)}
                className={choice(false)}
              >
                Inspect {name} rung by rung
              </button>
              {elsewhere.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTheme(item.id)}
                  className={choice(false)}
                >
                  Also in: {item.question}
                </button>
              ))}
            </div>
            {investigation && (
              <InvestigationPanel
                investigation={investigation}
                projectName={name}
              />
            )}
          </section>
        );
      })}

      <section aria-label="Lessons" className="space-y-1">
        <h4 className="font-medium">What carries across</h4>
        {theme.lessons.map((lesson) => (
          <p key={lesson}>{lesson}</p>
        ))}
      </section>
      <section aria-label="Evidence gaps" className="space-y-1">
        <h4 className="font-medium">What the evidence does not show</h4>
        <ul className="list-disc space-y-1 pl-5 text-observatory-muted">
          {theme.gaps.map((gap) => (
            <li key={gap}>{gap}</li>
          ))}
        </ul>
      </section>
      <GroupingNote />
      <script
        type="application/json"
        data-engine-room-theme={theme.id}
        dangerouslySetInnerHTML={{ __html: jsonForScript(theme) }}
      />
    </article>
  );
}
