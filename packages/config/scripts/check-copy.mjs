#!/usr/bin/env node
// Fails on em dashes and banned phrases in UI copy (CLAUDE.md, ADR W-13).
// Usage: node packages/config/scripts/check-copy.mjs [dir ...]
// Defaults to apps/*/app, apps/*/components and packages/ui.

import { existsSync, readdirSync, readFileSync } from "node:fs";
import { extname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("../../../", import.meta.url));
const SKIP = new Set(["node_modules", ".next", ".turbo"]);
const EXTENSIONS = new Set(
  ".ts .tsx .js .jsx .mjs .md .mdx .css .json .html .txt .svg".split(" "),
);

const EM_DASH = /\u2014|&mdash;|&#8212;|&#x2014;|\\u2014/i;
const BANNED_PHRASES = [
  "seamless",
  "effortless",
  "unlock",
  "supercharge",
  "elevate",
  "empower",
  "game-changer",
  "cutting-edge",
  "world-class",
  "in one place",
  "welcome back",
  ", not just",
  "isn't just",
];

function* walk(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (SKIP.has(entry.name)) continue;
    const path = join(dir, entry.name);
    if (entry.isDirectory()) yield* walk(path);
    else if (EXTENSIONS.has(extname(entry.name))) yield path;
  }
}

function defaultDirs() {
  const apps = readdirSync(join(ROOT, "apps"));
  return [
    ...apps.flatMap((app) => [
      join(ROOT, "apps", app, "app"),
      join(ROOT, "apps", app, "components"),
    ]),
    join(ROOT, "packages/ui"),
  ].filter((dir) => existsSync(dir));
}

const args = process.argv.slice(2);
const dirs = args.length > 0 ? args.map((dir) => resolve(dir)) : defaultDirs();
const problems = [];
let filesChecked = 0;

for (const dir of dirs) {
  for (const file of walk(dir)) {
    filesChecked++;
    const lines = readFileSync(file, "utf8").split(/\r?\n/);
    lines.forEach((line, index) => {
      const where = `${relative(ROOT, file)}:${index + 1}`;
      // Treat curly and escaped apostrophes as straight ones.
      const text = line
        .toLowerCase()
        .replace(/[\u2018\u2019]|&apos;|&rsquo;|&#39;/g, "'");

      if (EM_DASH.test(line)) problems.push(`${where}  em dash`);
      for (const phrase of BANNED_PHRASES) {
        if (text.includes(phrase)) {
          problems.push(`${where}  banned phrase "${phrase}"`);
        }
      }
    });
  }
}

if (problems.length > 0) {
  console.error(`check:copy found ${problems.length} problem(s):\n`);
  for (const problem of problems) console.error(`  ${problem}`);
  process.exit(1);
}

console.log(`check:copy passed (${filesChecked} files checked).`);
