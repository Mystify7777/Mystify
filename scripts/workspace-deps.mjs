// Lists which packages of a workspace (monorepo) use which others.
//
// Usage: node workspace-deps.mjs <checkout> <dir[=entry]> ...
//   e.g. node workspace-deps.mjs ../devlens packages/core packages/panel \
//          apps/playground=main.ts
//
// Each <dir> holds a package.json. <entry> is the file that stands for the
// package (default src/index.ts), relative to <dir>.
//
// A package uses another when BOTH are true, and the script stops with an
// error (exit code 1) when they disagree, so the two are never mixed up:
//   - its package.json lists the other as a `workspace:` dependency, and
//   - a non-test source file under <dir> imports or re-exports the other by
//     name (`from "@scope/name"`).
// Type-only imports count: for packages that plug into a shared contract the
// types ARE the coupling. Each link says how many files import it as a value
// and how many only as a type.
//
// Prints JSON: { packages: [{ name, dir, entry, description }],
//                edges: [{ from, to, valueFiles, typeFiles }] }.
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, resolve, sep } from "node:path";

const [root, ...specs] = process.argv.slice(2);
const packages = specs.map((spec) => {
  const [dir, entry = "src/index.ts"] = spec.split("=");
  const manifest = JSON.parse(
    readFileSync(resolve(root, dir, "package.json"), "utf8"),
  );
  return {
    name: manifest.name,
    dir,
    entry: `${dir}/${entry}`,
    description: manifest.description ?? "",
    declared: Object.entries({
      ...manifest.dependencies,
      ...manifest.devDependencies,
      ...manifest.peerDependencies,
    })
      .filter(([, range]) => String(range).startsWith("workspace:"))
      .map(([name]) => name),
  };
});
const names = new Set(packages.map((item) => item.name));

const walk = (dir) =>
  readdirSync(dir).flatMap((name) => {
    if (name === "node_modules" || name === "dist") return [];
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
const sourceFiles = (dir) =>
  walk(resolve(root, dir)).filter(
    (path) =>
      /\.(js|ts|tsx)$/.test(path) &&
      !/\.test\.|\.d\.ts$|vitest\.config/.test(path) &&
      !path.split(sep).includes("tests"),
  );

const FROM =
  /^[ \t]*(import|export)\s+(type\s+)?([^;'"]*?)\s*from\s*["']([^"']+)["']/gm;
const edges = [];
const problems = [];
for (const item of packages) {
  const used = new Map();
  for (const file of sourceFiles(item.dir)) {
    const source = readFileSync(file, "utf8");
    for (const [, , type, clause, spec] of source.matchAll(FROM)) {
      if (!names.has(spec) || spec === item.name) continue;
      // `import { type A, type B }` has no run-time part either.
      const onlyTypes =
        !!type ||
        (/^\{[^}]*\}$/.test(clause.trim()) &&
          clause
            .trim()
            .slice(1, -1)
            .split(",")
            .map((part) => part.trim())
            .filter(Boolean)
            .every((part) => part.startsWith("type ")));
      const entry = used.get(spec) ?? {
        valueFiles: new Set(),
        typeFiles: new Set(),
      };
      entry[onlyTypes ? "typeFiles" : "valueFiles"].add(file);
      used.set(spec, entry);
    }
  }
  for (const spec of used.keys())
    if (!item.declared.includes(spec) && names.has(spec))
      problems.push(`${item.name} imports ${spec} but does not declare it`);
  for (const spec of item.declared)
    if (names.has(spec) && !used.has(spec))
      problems.push(
        `${item.name} declares ${spec} but no source file imports it`,
      );
  for (const [to, entry] of used)
    edges.push({
      from: item.name,
      to,
      valueFiles: entry.valueFiles.size,
      typeFiles: entry.typeFiles.size,
    });
}

if (problems.length) {
  console.error(
    `workspace-deps: package.json and the code disagree:\n` +
      problems.map((line) => `  - ${line}`).join("\n"),
  );
  process.exit(1);
}
console.log(
  JSON.stringify(
    {
      packages: packages.map((item) => ({
        name: item.name,
        dir: item.dir,
        entry: item.entry,
        description: item.description,
      })),
      edges,
    },
    null,
    1,
  ),
);
