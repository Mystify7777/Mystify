import React, { useState } from "react";
import {
  hasActiveFilters,
  type ExplorerFacets,
  type ExplorerFilters,
  type FacetOption,
} from "@/features/explorer/explorer-model";
import {
  ACCENT,
  CHIP_BASE,
  CHIP_OFF,
  CHIP_ON,
  FOCUS,
} from "@/features/explorer/explorer-styles";

/** Technologies shown before "Show all"; selected ones are always visible. */
const COLLAPSED_TECHNOLOGIES = 10;

function Chip({
  option,
  onToggle,
}: {
  option: FacetOption;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={option.selected}
      disabled={!option.selected && option.count === 0}
      onClick={onToggle}
      className={`${CHIP_BASE} ${option.selected ? CHIP_ON : CHIP_OFF}`}
    >
      {option.label}
      <span className="text-[10px] opacity-70">{option.count}</span>
    </button>
  );
}

function Group({
  title,
  hint,
  children,
}: {
  title: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <fieldset className="min-w-0">
      <legend
        className={`font-mono text-[11px] uppercase tracking-wider ${ACCENT.text}`}
      >
        {title}
      </legend>
      {hint ? (
        <p className="mt-1 text-xs text-observatory-muted">{hint}</p>
      ) : null}
      <div className="mt-2 flex flex-wrap gap-2">{children}</div>
    </fieldset>
  );
}

interface FilterPanelProps {
  filters: ExplorerFilters;
  facets: ExplorerFacets;
  onQueryChange: (query: string) => void;
  onToggleType: (value: ExplorerFilters["types"][number]) => void;
  onToggleStatus: (value: ExplorerFilters["statuses"][number]) => void;
  onToggleTechnology: (key: string) => void;
  onToggleEvolved: () => void;
  onClear: () => void;
}

export function FilterPanel({
  filters,
  facets,
  onQueryChange,
  onToggleType,
  onToggleStatus,
  onToggleTechnology,
  onToggleEvolved,
  onClear,
}: FilterPanelProps) {
  const [showAllTech, setShowAllTech] = useState(false);

  const visibleTechnologies = showAllTech
    ? facets.technologies
    : facets.technologies.filter(
        (option, index) => index < COLLAPSED_TECHNOLOGIES || option.selected,
      );
  const hiddenCount = facets.technologies.length - visibleTechnologies.length;

  return (
    <form
      role="search"
      aria-label="Filter projects"
      onSubmit={(event) => event.preventDefault()}
      className="space-y-4"
    >
      <div>
        <label
          htmlFor="explorer-search"
          className="font-mono text-[11px] uppercase tracking-wider text-observatory-muted"
        >
          Search projects
        </label>
        <input
          id="explorer-search"
          type="search"
          value={filters.query}
          onChange={(event) => onQueryChange(event.target.value)}
          placeholder="Name, question, technology…"
          autoComplete="off"
          className={`mt-1 w-full rounded-lg border border-white/10 bg-observatory-surface px-3 py-2 text-sm text-observatory-ink placeholder:text-observatory-muted ${FOCUS}`}
        />
      </div>

      {facets.types.length > 0 ? (
        <Group title="Kind">
          {facets.types.map((option) => (
            <Chip
              key={option.value}
              option={option}
              onToggle={() => onToggleType(option.value)}
            />
          ))}
        </Group>
      ) : null}

      {facets.statuses.length > 0 ? (
        <Group title="Status" hint="As recorded in the registry.">
          {facets.statuses.map((option) => (
            <Chip
              key={option.value}
              option={option}
              onToggle={() => onToggleStatus(option.value)}
            />
          ))}
        </Group>
      ) : null}

      <Group title="Evolution">
        <button
          type="button"
          aria-pressed={facets.evolved.selected}
          disabled={!facets.evolved.selected && facets.evolved.count === 0}
          onClick={onToggleEvolved}
          className={`${CHIP_BASE} ${facets.evolved.selected ? CHIP_ON : CHIP_OFF}`}
        >
          Has version history
          <span className="text-[10px] opacity-70">{facets.evolved.count}</span>
        </button>
      </Group>

      {facets.technologies.length > 0 ? (
        <Group
          title="Technologies"
          hint="Choose several to narrow to projects using all of them."
        >
          {visibleTechnologies.map((option) => (
            <Chip
              key={option.value}
              option={option}
              onToggle={() => onToggleTechnology(option.value)}
            />
          ))}
          {hiddenCount > 0 || showAllTech ? (
            <button
              type="button"
              aria-expanded={showAllTech}
              onClick={() => setShowAllTech((value) => !value)}
              className={`${CHIP_BASE} ${CHIP_OFF} border-dashed`}
            >
              {showAllTech ? "Show fewer" : `Show ${hiddenCount} more`}
            </button>
          ) : null}
        </Group>
      ) : null}

      <button
        type="button"
        onClick={onClear}
        disabled={!hasActiveFilters(filters)}
        className={`rounded-lg border border-white/10 px-3 py-1.5 font-mono text-[11px] text-observatory-ink hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-40 ${FOCUS}`}
      >
        Clear filters
      </button>
    </form>
  );
}
