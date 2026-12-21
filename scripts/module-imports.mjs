// Lists which source files of one folder use which others, from their imports.
//
// Usage: node module-imports.mjs <checkout> <folder> [barrel ...]
//        node module-imports.mjs <checkout> <folder> --reach <file ...>
//        node module-imports.mjs <checkout> <folder> --only <file ...>
//        ... [--prefix @/=src/ ...]   (tsconfig-style path aliases)
//
// With --reach the map is not a folder but a slice: the named files (relative
// to <folder>) and everything they depend on, however deep. A dependency
// outside <folder> is an error, not silently dropped.
//
// With --only the map is exactly the named files (relative to <folder>); links
// between them are listed and every import of any other file is left out. Use
// it when a hand-picked set is the point, and say so next to the data.
//
// Supported, and followed when the target is a relative path:
//   import { a, b as c } from "./x"      import d from "./x"
//   import d, { a } from "./x"           import * as ns from "./x"
//   import "./x"                         export { a } from "./x"
//   export * from "./x"                  export * as ns from "./x"
//
// - `.js`, `.ts` and `.tsx` files; specifiers with or without an extension.
// - Tests are skipped, and so are files named as barrels (files that only
//   re-export): they would link to everything.
// - A named import is followed through re-exports (`export { a } from`,
//   `export * from`) to the file that defines the name, so a facade does not
//   hide the real dependency. Those links say `via`.
// - Type-only imports (`import type`, `export type`, and `{ type A }` lists
//   where every name is a type) are skipped on purpose: they are erased when
//   the code is built, and are not a runtime dependency.
// - Imports of files outside the folder and of packages are not listed.
//
// Anything else that can load a relative file (`import(...)`, `require(...)`,
// or a relative specifier that does not resolve to a file) is NOT guessed at:
// the script lists it on stderr and exits with code 1, so a graph is never
// printed with edges silently missing.
//
// Prints JSON: { files, edges: [{ from, to, via? }] }.
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";

// `--prefix @/=src/` (path from <checkout>): imports starting with the prefix
// are followed, like a tsconfig `paths` alias. Write it once per alias.
const prefixes = [];
const args = [];
const raw = process.argv.slice(2);
for (let i = 0; i < raw.length; i++) {
  if (raw[i] === "--prefix") {
    const [name, path] = (raw[++i] ?? "").split("=");
    if (!name || !path) throw new Error("--prefix needs name=path");
    prefixes.push([name, path]);
  } else args.push(raw[i]);
}
const [root, folder] = args;
const reachAt = args.indexOf("--reach");
const onlyAt = args.indexOf("--only");
const reach = reachAt === -1 ? null : args.slice(reachAt + 1);
const only = onlyAt === -1 ? null : args.slice(onlyAt + 1);
const barrels = reach || only ? [] : args.slice(2);
const dir = resolve(root, folder);
// One folder: its source files. With --reach: the starting files, and every file
// they depend on, found as the imports are read.
const files = reach
  ? [...reach]
  : only
    ? [...only]
    : readdirSync(dir)
        .filter(
          (name) =>
            /\.(js|ts|tsx)$/.test(name) &&
            !name.includes(".test.") &&
            !barrels.includes(name),
        )
        .sort();

const read = (file) => readFileSync(file, "utf8");
const here = (file) => relative(dir, file);

// Works for `./x.js` and for extensionless `./x` (TypeScript), also `./x/index`.
const EXTENSIONS = [
  "",
  ".js",
  ".ts",
  ".tsx",
  "/index.js",
  "/index.ts",
  "/index.tsx",
];
const prefixed = (spec) => prefixes.find(([name]) => spec.startsWith(name));
const isLocal = (spec) => spec.startsWith(".") || !!prefixed(spec);
const specFile = (from, spec) => {
  const alias = prefixed(spec);
  if (alias) spec = resolve(root, alias[1] + spec.slice(alias[0].length));
  const base = resolve(dirname(from), spec);
  for (const ext of EXTENSIONS) {
    const target = base + ext;
    if (existsSync(target) && statSync(target).isFile()) return target;
  }
  return null;
};

// Statements start a line (so text inside comments is not read as code). The
// clause between the keyword and `from` holds no quotes or semicolons.
const IMPORT_FROM =
  /^[ \t]*import\s+(type\s+)?([^;'"]*?)\s*from\s*["']([^"']+)["']/gm;
const IMPORT_BARE = /^[ \t]*import\s*["']([^"']+)["']/gm;
const EXPORT_FROM =
  /^[ \t]*export\s+(type\s+)?(\*(?:\s+as\s+[\w$]+)?|\{[^}]*\})\s*from\s*["']([^"']+)["']/gm;
// Strings are kept, comments dropped: a comment that says "this import (..." or a
// JSDoc `import("pkg").Type` is not a load of a file.
const COMMENTS =
  /("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\.|[^`\\])*`)|\/\*[\s\S]*?\*\/|\/\/[^\n]*/g;
const withoutComments = (source) =>
  source.replace(COMMENTS, (m, kept) => kept ?? " ");
const DYNAMIC = /(?<![\w$.])(?:import|require)\s*\(\s*([^)]*)\)/g;

// `a, b as c, type D` -> [{ local, original, type }]
const specifiers = (list) =>
  list
    .replace(/^\{|\}$/g, "")
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => {
      const type = /^type\s+/.test(part);
      const [original, alias] = part.replace(/^type\s+/, "").split(/\s+as\s+/);
      return { original, exported: alias ?? original, type };
    });

const DECLARES = (name) =>
  new RegExp(
    String.raw`^[ \t]*export\s+(?:declare\s+)?(?:async\s+)?(?:const|let|var|function\*?|class|abstract\s+class|enum|namespace)\s+${name.replace(/\$/g, "\\$")}\b`,
    "m",
  );
const LOCAL_LIST = /^[ \t]*export\s*\{([^}]*)\}\s*(?!from)(?:;|$)/gm;

/**
 * Where `name`, as exported by `file`, is defined: the file and the facade
 * files passed through (outermost first), or null when it cannot be found.
 */
function definedIn(file, name, hops = [], seen = new Set()) {
  if (seen.has(file)) return null;
  seen.add(file);
  const source = read(file);
  if (DECLARES(name).test(source)) return { file, hops };
  for (const [, list] of source.matchAll(LOCAL_LIST)) {
    if (specifiers(list).some((item) => item.exported === name))
      return { file, hops };
  }
  const via = [...hops, here(file)];
  for (const [, type, clause, spec] of source.matchAll(EXPORT_FROM)) {
    const next = !type && isLocal(spec) && specFile(file, spec);
    if (!next) continue;
    if (clause.startsWith("{")) {
      const hit = specifiers(clause).find((item) => item.exported === name);
      if (hit)
        return (
          definedIn(next, hit.original, via, seen) ?? { file: next, hops: via }
        );
    } else if (!clause.includes(" as ")) {
      const found = definedIn(next, name, via, seen);
      if (found) return found;
    }
  }
  return null;
}

const edges = [];
const unsupported = [];
const add = (from, target, via) => {
  const to = here(target);
  if (to === from) return;
  if (reach && !files.includes(to)) {
    if (to.startsWith("..")) {
      unsupported.push(`${from}: depends on ${to}, outside ${folder}`);
      return;
    }
    files.push(to);
  }
  if (!files.includes(to)) return;
  if (edges.some((edge) => edge.from === from && edge.to === to)) return;
  edges.push(via?.length ? { from, to, via } : { from, to });
};

for (let index = 0; index < files.length; index++) {
  const from = files[index];
  const path = join(dir, from);
  const source = read(path);
  const target = (spec, what) => {
    if (!isLocal(spec)) {
      // `@/x` or `~/x` that no --prefix explains is local code, not a package.
      if (/^[@~]\//.test(spec))
        unsupported.push(
          `${from}: "${spec}" looks like a path alias; pass --prefix`,
        );
      return null;
    }
    const found = specFile(path, spec);
    if (!found)
      unsupported.push(`${from}: ${what} "${spec}" does not resolve to a file`);
    return found;
  };

  for (const [, type, clause, spec] of source.matchAll(IMPORT_FROM)) {
    if (type) continue;
    const imported = target(spec, "import of");
    if (!imported) continue;
    const braces = clause.match(/\{([^}]*)\}/);
    const named = braces ? specifiers(braces[1]) : [];
    const rest = clause.replace(/\{[^}]*\}/, "").replace(/[\s,]/g, "");
    // Only type names listed: nothing exists at run time.
    if (braces && !rest && named.length && named.every((item) => item.type))
      continue;
    // A default import or `* as ns` uses the module itself.
    if (rest) add(from, imported);
    for (const item of named.filter((entry) => !entry.type)) {
      const found = definedIn(imported, item.original) ?? {
        file: imported,
        hops: [],
      };
      add(from, found.file, found.hops);
    }
  }
  for (const [, spec] of source.matchAll(IMPORT_BARE)) {
    const imported = target(spec, "import of");
    if (imported) add(from, imported);
  }
  // A file that re-exports from another one depends on it too.
  for (const [, type, , spec] of source.matchAll(EXPORT_FROM)) {
    const reexported = !type && target(spec, "re-export of");
    if (reexported) add(from, reexported);
  }
  for (const [, argument] of withoutComments(source).matchAll(DYNAMIC)) {
    if (/^["']\./.test(argument.trim()) || !/^["']/.test(argument.trim()))
      unsupported.push(
        `${from}: import()/require() of ${argument.trim() || "(unknown)"} is not followed`,
      );
  }
}

if (unsupported.length) {
  console.error(
    `module-imports: cannot give a complete graph for ${folder}:\n` +
      unsupported.map((line) => `  - ${line}`).join("\n"),
  );
  process.exit(1);
}
console.log(JSON.stringify({ files: files.sort(), edges }, null, 1));
