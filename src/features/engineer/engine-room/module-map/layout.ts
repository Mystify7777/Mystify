import type { ModuleMap } from "./types";

/** Lanes below this leave the map short and the nodes crowded. */
const MIN_LANES = 12;
/** Percent kept clear at the top and bottom, for nodes whose label wraps. */
const EDGE = 6;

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
 * keep the order the map lists them in, spread over the lanes of their column
 * parity. Needs the links to have no cycle.
 */
export function layoutColumns(map: ModuleMap): {
  placed: Placed[];
  columns: number;
  /** How many evenly spaced rows the map is divided into. */
  lanes: number;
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

  // Even columns use the even lanes and odd columns the odd ones, so two
  // modules in neighbouring columns are never level, however wide their labels.
  const tallest = Math.max(...members.map((ids) => ids.length));
  const lanes = Math.max(MIN_LANES, tallest * 2);
  const placed = members.flatMap((ids, column) =>
    ids.map((id, row) => {
      const slot = Math.floor(((row + 0.5) / ids.length) * (lanes / 2));
      return {
        id,
        column,
        row,
        x: columns === 1 ? 50 : 12 + (76 * column) / (columns - 1),
        y: EDGE + ((100 - 2 * EDGE) * (slot * 2 + (column % 2) + 0.5)) / lanes,
      };
    }),
  );
  return { placed, columns, lanes };
}
