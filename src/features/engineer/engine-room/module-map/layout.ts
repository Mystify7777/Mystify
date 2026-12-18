import type { ModuleMap } from "./types";

export interface Placed {
  id: string;
  /** 0 is left: modules nothing else uses. Each step right is one level deeper. */
  column: number;
  /** Position in the column, from the top. */
  row: number;
  /** Position as a percent of the map. */
  x: number;
  y: number;
}

/**
 * Columns by how deep a module sits in the chain of uses: a module goes one
 * column right of the deepest module that uses it. Within a column, modules
 * keep the order the map lists them in. Needs the links to have no cycle.
 */
export function layoutColumns(map: ModuleMap): {
  placed: Placed[];
  columns: number;
} {
  const usersOf = new Map<string, string[]>();
  for (const { from, to } of map.links) {
    usersOf.set(to, [...(usersOf.get(to) ?? []), from]);
  }

  const depth = new Map<string, number>();
  const visiting = new Set<string>();
  const columnOf = (id: string): number => {
    const known = depth.get(id);
    if (known !== undefined) return known;
    if (visiting.has(id))
      throw new Error(`${map.projectId}: links form a cycle at ${id}`);
    visiting.add(id);
    const column =
      Math.max(-1, ...(usersOf.get(id) ?? []).map((user) => columnOf(user))) +
      1;
    visiting.delete(id);
    depth.set(id, column);
    return column;
  };

  const columns = Math.max(...map.modules.map((item) => columnOf(item.id))) + 1;
  const members = Array.from({ length: columns }, (): string[] => []);
  for (const item of map.modules) members[columnOf(item.id)]!.push(item.id);

  const placed = members.flatMap((ids, column) =>
    ids.map((id, row) => ({
      id,
      column,
      row,
      x: columns === 1 ? 50 : 12 + (76 * column) / (columns - 1),
      y: ((row + 1) / (ids.length + 1)) * 100,
    })),
  );
  return { placed, columns };
}
