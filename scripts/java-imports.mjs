// Lists which Java classes of one source folder use which others.
//
// Usage: node java-imports.mjs <checkout> <folder> [excluded ...]
//   e.g. node java-imports.mjs ../StockSphere backend/src/main/java/com/stocksphere \
//          auth/dto product/dto
//
// Excluded folders or files are given relative to <folder>; they are left out
// of the graph (for example DTOs, which only carry data).
//
// A file uses a class of the folder when its code (comments and strings
// removed) names that class AND one of these makes the name mean that class:
//   - `import pkg.Class;` or `import static pkg.Class.member;`
//   - `import pkg.*;` for the class's package
//   - the class is in the same package as the file (Java needs no import)
// A file that imports a different class with the same simple name (for example
// Spring's `User`) is not linked to ours.
//
// Not guessed at: a fully qualified name written in the code
// (`com.pkg.Class x`), or an import of the folder's package that names no class
// of it. The script lists these on stderr and exits with code 1, so a graph is
// never printed with edges silently missing.
//
// Only compile-time references are read. Spring wiring by configuration files
// or reflection is not seen.
//
// Prints JSON: { files, edges: [{ from, to }] }, paths relative to <folder>.
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative, resolve, sep } from "node:path";

const [root, folder, ...excluded] = process.argv.slice(2);
const base = resolve(root, folder);

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
}
const rel = (path) => relative(base, path).split(sep).join("/");
const files = walk(base)
  .filter((path) => path.endsWith(".java"))
  .map(rel)
  .filter(
    (file) =>
      !excluded.some((path) => file === path || file.startsWith(`${path}/`)),
  )
  .sort();

const stripCode = (source) =>
  source
    .replace(/\/\*[\s\S]*?\*\//g, " ")
    .replace(/\/\/.*$/gm, " ")
    .replace(/"""[\s\S]*?"""/g, '""')
    .replace(/"(?:\\.|[^"\\\n])*"/g, '""')
    .replace(/'(?:\\.|[^'\\\n])'/g, "''");

const info = new Map();
for (const file of files) {
  const code = stripCode(readFileSync(join(base, file), "utf8"));
  const pkg = code.match(/^\s*package\s+([\w.]+)\s*;/m)?.[1] ?? "";
  const imports = [
    ...code.matchAll(/^\s*import\s+(static\s+)?([\w.]+?)(\.\*)?\s*;/gm),
  ].map(([, isStatic, name, star]) => ({ isStatic, name, star: !!star }));
  const body = code
    .replace(/^\s*(package|import)\s[^;]*;/gm, " ")
    .replace(/\s+/g, " ");
  info.set(file, {
    pkg,
    imports,
    body,
    simple: file
      .split("/")
      .pop()
      .replace(/\.java$/, ""),
  });
}
const byQualified = new Map(
  [...info].map(([file, item]) => [`${item.pkg}.${item.simple}`, file]),
);
const packages = new Set([...info.values()].map((item) => item.pkg));
const root_ = [...packages].sort((a, b) => a.length - b.length)[0] ?? "";

const edges = [];
const unsupported = [];
for (const [from, item] of info) {
  const uses = new Set();
  const imported = new Map(); // simple name -> qualified name it was imported as
  for (const { isStatic, name, star } of item.imports) {
    if (star) {
      if (!isStatic && name.startsWith(root_) && !packages.has(name))
        unsupported.push(
          `${from}: import of ${name}.* names no class of the folder`,
        );
      continue;
    }
    const qualified = isStatic ? name.replace(/\.[^.]+$/, "") : name;
    imported.set(qualified.split(".").pop(), qualified);
  }
  const wildcard = item.imports
    .filter((entry) => entry.star && !entry.isStatic)
    .map((entry) => entry.name);
  for (const [to, other] of info) {
    if (to === from) continue;
    if (!new RegExp(`(?<![\\w$.])${other.simple}(?![\\w$])`).test(item.body))
      continue;
    const qualified = `${other.pkg}.${other.simple}`;
    const importedAs = imported.get(other.simple);
    const means =
      importedAs !== undefined
        ? importedAs === qualified
        : other.pkg === item.pkg || wildcard.includes(other.pkg);
    if (means) uses.add(to);
  }
  for (const to of uses) edges.push({ from, to });
  // `com.pkg.Class` written out in the code needs no import.
  for (const [qualified] of byQualified)
    if (item.body.includes(qualified))
      unsupported.push(
        `${from}: fully qualified name ${qualified} in the code`,
      );
}

if (unsupported.length) {
  console.error(
    `java-imports: cannot give a complete graph for ${folder}:\n` +
      unsupported.map((line) => `  - ${line}`).join("\n"),
  );
  process.exit(1);
}
console.log(JSON.stringify({ files, edges }, null, 1));
