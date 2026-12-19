// Lists which source files of one folder use which others, from their imports.
//
// Usage: node module-imports.mjs <checkout> <folder> [barrel ...]
//
// - Tests are skipped, and so are files named as barrels (files that only
//   re-export): they would link to everything.
// - An import is followed through re-exports to the file that defines the name,
//   so a facade does not hide the real dependency. Those links say `via`.
// - Imports of files outside the folder and of packages are not listed.
//
// Prints JSON: { files, edges: [{ from, to, via? }] }.
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";

const [root, folder, ...barrels] = process.argv.slice(2);
const dir = resolve(root, folder);
const files = readdirSync(dir)
  .filter(
    (name) =>
      /\.(js|ts|tsx)$/.test(name) &&
      !name.includes(".test.") &&
      !barrels.includes(name),
  )
  .sort();

const read = (file) => readFileSync(file, "utf8");
// Works for `./x.js` and for extensionless `./x` (TypeScript), also `./x/index`.
const EXTENSIONS = ["", ".js", ".ts", ".tsx", "/index.ts", "/index.tsx"];
const specFile = (from, spec) => {
  const base = resolve(dirname(from), spec);
  for (const ext of EXTENSIONS) {
    const target = base + ext;
    if (existsSync(target) && statSync(target).isFile()) return target;
  }
  return null;
};

// `import { a, b as c } from "x"` and `export { a, b } from "x"`.
const NAMED_IMPORT = /import\s*\{([^}]*)\}\s*from\s*["']([^"']+)["']/g;
const NAMED_EXPORT = /export\s*\{([^}]*)\}\s*from\s*["']([^"']+)["']/g;
const DEFAULT_IMPORT =
  /import\s+[\w$]+\s*(?:,\s*\{[^}]*\})?\s*from\s*["']([^"']+)["']/g;
const names = (list) =>
  list
    .split(",")
    .map((part) => part.trim().split(/\s+as\s+/)[0])
    .filter(Boolean);

/** The file that defines `name`, and the hops it was re-exported through. */
function definedIn(file, name, hops = []) {
  for (const [, list, spec] of read(file).matchAll(NAMED_EXPORT)) {
    if (!names(list).includes(name)) continue;
    const next = specFile(file, spec);
    if (next)
      return definedIn(next, name, [...hops, relative(dir, file) || file]);
  }
  return { file, hops };
}

const edges = [];
const add = (from, target, via) => {
  const to = relative(dir, target);
  if (!files.includes(to) || to === from) return;
  if (edges.some((edge) => edge.from === from && edge.to === to)) return;
  edges.push(via?.length ? { from, to, via } : { from, to });
};

for (const from of files) {
  const path = join(dir, from);
  const source = read(path);
  for (const [, list, spec] of source.matchAll(NAMED_IMPORT)) {
    if (!spec.startsWith(".")) continue;
    const imported = specFile(path, spec);
    if (!imported) continue;
    for (const name of names(list)) {
      const found = definedIn(imported, name);
      // Hops are the facade files passed through, outermost first.
      add(
        from,
        found.file,
        found.hops.map((hop) => relative(dir, resolve(dir, hop))),
      );
    }
  }
  for (const [, spec] of source.matchAll(DEFAULT_IMPORT)) {
    const imported = spec.startsWith(".") && specFile(path, spec);
    if (imported) add(from, imported);
  }
}
console.log(JSON.stringify({ files, edges }, null, 1));
