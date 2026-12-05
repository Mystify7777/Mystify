import React from "react";
import type { EvolutionLayer } from "@/features/projects/view-model";

interface EvolutionChainProps {
  layer: EvolutionLayer;
  onSelectProject?: (projectId: string) => void;
}

/** Layer 5: the same registry records, in order, with the current one marked. */
export function EvolutionChain({
  layer,
  onSelectProject,
}: EvolutionChainProps) {
  return (
    <ol className="space-y-3">
      {layer.nodes.map((node) => (
        <li
          key={node.id}
          aria-current={node.isCurrent ? "step" : undefined}
          data-evolution-node={node.id}
          className={`rounded-xl border p-3 ${
            node.isCurrent ? "border-white/25 bg-white/5" : "border-white/10"
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-observatory-ink">
              {node.versionLabel ? (
                <span className="mr-2 font-mono text-xs text-observatory-muted">
                  {node.versionLabel}
                </span>
              ) : null}
              {node.name}
              <span className="ml-2 font-mono text-[11px] text-observatory-muted">
                {node.statusLabel}
              </span>
            </p>

            {node.isCurrent ? (
              <span className="font-mono text-[11px] text-observatory-muted">
                Viewing
              </span>
            ) : (
              <button
                type="button"
                onClick={() => onSelectProject?.(node.id)}
                aria-label={`View ${node.name}${
                  node.versionLabel ? ` ${node.versionLabel}` : ""
                }`}
                className="rounded-lg border border-white/10 px-3 py-1 font-mono text-[11px] text-observatory-ink transition duration-observatory ease-observatory hover:bg-white/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-observatory-amber"
              >
                View
              </button>
            )}
          </div>

          {node.summary ? (
            <p className="mt-2 text-xs leading-5 text-observatory-muted">
              {node.summary}
            </p>
          ) : null}
        </li>
      ))}
    </ol>
  );
}
