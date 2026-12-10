#!/usr/bin/env node

/**
 * Sync the bundled skill from the CloudBase-MCP monorepo into this
 * Antigravity plugin, so the plugin is a build output and never hand-edited.
 *
 * Usage:
 *   node scripts/build-from-monorepo.mjs           Rebuild skills/ + assets/
 *   node scripts/build-from-monorepo.mjs --check   Fail if the output is stale
 *
 * Only skills/ and assets/ are generated. plugin.json, mcp_config.json,
 * README.md, rules/, CHANGELOG.md, LICENSE and the CI workflow are source files
 * of this repo and are never touched.
 */

import crypto from "crypto";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const TARGET_ROOT = path.resolve(__dirname, "..");
const MONOREPO = process.env.CLOUDBASE_MONOREPO || "/Users/bookerzhao/Projects/CloudBase-MCP";
const SOURCE_SKILLS = path.join(MONOREPO, "plugin", "cloudbase", "skills");
const SOURCE_LOGO = path.join(MONOREPO, "plugin", "cloudbase", "assets", "logo.png");

// One self-contained skill, matching the layout of the published partner plugins.
const SKILLS = ["cloudbase"];
const SKIP = new Set([".DS_Store", ".gitkeep"]);
const GENERATED_ROOTS = ["skills", "assets"];

// Prose mentions of files that live in other, unbundled CloudBase skills. They
// are not links into this plugin. checkReferences() skips only these exact
// strings; every other unresolved relative path is a hard error in both modes.
// Generic placeholders such as `references/<skill-id>/SKILL.md` are skipped by
// the placeholder rule in checkReferences(), not registered here.
const EXTERNAL_PROSE = new Map([
  ["skills/cloudbase/references/deployment-workflow.md", ["references/protocols/deployment-share.md"]],
  ["skills/cloudbase/references/tooling-fallback.md", ["references/core.md"]],
]);

const BACKTICK_REF = /`((?:\.\.\/|references\/)[^`\s]+)`/g;
const MARKDOWN_LINK = /\]\(((?:references\/|\.\.\/)[^)\s]+)\)/g;

/** Return paths relative to `dir`, including nested directories. */
function walk(dir, base = "") {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP.has(entry.name)) continue;
    const rel = base ? `${base}/${entry.name}` : entry.name;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full, rel));
    else if (entry.isFile()) out.push(rel);
  }
  return out.sort();
}

function directoriesDeepestFirst(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const full = path.join(dir, entry.name);
    out.push(...directoriesDeepestFirst(full), full);
  }
  return out;
}

function sha256(buf) {
  return crypto.createHash("sha256").update(buf).digest("hex");
}

/** Antigravity reads only name and description from SKILL.md frontmatter. */
function normalizeSkillMd(text, skillName) {
  const m = text.match(/^---\n([\s\S]*?)\n---\n/);
  if (!m) throw new Error(`SKILL.md for ${skillName} has no YAML frontmatter`);
  const fields = {};
  for (const line of m[1].split("\n")) {
    if (!line.trim()) continue;
    const fm = line.match(/^([A-Za-z_][A-Za-z0-9_-]*):\s*(.*)$/);
    if (!fm) {
      throw new Error(
        `SKILL.md for ${skillName} has unsupported multi-line frontmatter: ${line.trim()}`
      );
    }
    fields[fm[1]] = fm[2];
  }
  if (!fields.name || !fields.description) {
    throw new Error(`SKILL.md for ${skillName} is missing name or description`);
  }
  // A folded/literal value (>-, >, |-, |) cannot be represented by the
  // line-based parser above; refuse instead of silently emitting a broken skill.
  if (/^[>|]/.test(fields.description)) {
    throw new Error(
      `SKILL.md for ${skillName} uses a folded/literal description; flatten it to a single line`
    );
  }
  if (fields.name !== skillName) {
    throw new Error(`SKILL.md for ${skillName} declares name: ${fields.name}`);
  }
  return `---\nname: ${fields.name}\ndescription: ${fields.description}\n---\n${text.slice(m[0].length)}`;
}

function expectedFiles() {
  const files = new Map();
  for (const name of SKILLS) {
    const dir = path.join(SOURCE_SKILLS, name);
    if (!fs.existsSync(path.join(dir, "SKILL.md"))) {
      throw new Error(`Missing source skill: ${dir}`);
    }
    for (const rel of walk(dir)) {
      const src = path.join(dir, rel);
      let buf = fs.readFileSync(src);
      if (rel === "SKILL.md") buf = Buffer.from(normalizeSkillMd(buf.toString("utf-8"), name));
      files.set(`skills/${name}/${rel}`, buf);
    }
  }
  files.set("assets/logo.png", fs.readFileSync(SOURCE_LOGO));
  return files;
}

/** Everything currently inside the generated roots, with no allowlist. */
function actualFiles() {
  const files = new Map();
  for (const root of GENERATED_ROOTS) {
    const full = path.join(TARGET_ROOT, root);
    if (!fs.existsSync(full)) continue;
    if (fs.statSync(full).isDirectory()) {
      for (const rel of walk(full)) files.set(`${root}/${rel}`, fs.readFileSync(path.join(full, rel)));
    } else files.set(root, fs.readFileSync(full));
  }
  return files;
}

/** Reject relative references that do not resolve to a file in the bundle. */
function checkReferences(files) {
  const problems = [];
  const notes = [];
  for (const [rel, buf] of files) {
    if (!/\.(md|yaml|yml)$/.test(rel)) continue;
    const text = buf.toString("utf-8");
    const refs = [
      ...[...text.matchAll(BACKTICK_REF)].map((m) => m[1]),
      ...[...text.matchAll(MARKDOWN_LINK)].map((m) => m[1]),
    ];
    for (const raw of refs) {
      const ref = raw.replace(/[.,;:]+$/, "");
      // Generic placeholders in prose, not concrete file paths.
      if (ref.endsWith("/") || ref.includes("...") || ref.includes("<")) continue;
      if ((EXTERNAL_PROSE.get(rel) || []).includes(ref)) {
        notes.push(`${rel}: ${ref}`);
        continue;
      }
      // `references/...` is relative to the skill folder; `../...` to the file.
      const skillRoot = rel.split("/").slice(0, 2).join("/");
      const base = ref.startsWith("../") ? path.dirname(rel) : skillRoot;
      const key = path.posix.normalize(path.posix.join(base, ref));
      if (!files.has(key)) problems.push(`${rel}: ${ref} -> ${key}`);
    }
  }
  return { problems, notes };
}

/** Routing hints are skill IDs from the wider pack, documented as out of scope. */
function countRoutingHints(files) {
  const sourceSkills = new Set(fs.readdirSync(SOURCE_SKILLS, { withFileTypes: true })
    .filter((e) => e.isDirectory()).map((e) => e.name));
  const hints = new Set();
  for (const [rel, buf] of files) {
    if (!/\.(md|yaml|yml)$/.test(rel)) continue;
    const text = buf.toString("utf-8");
    for (const m of text.matchAll(/`([a-z0-9]+(?:-[a-z0-9]+)+)`/g)) {
      if (sourceSkills.has(m[1]) && !SKILLS.includes(m[1])) hints.add(m[1]);
    }
    for (const m of text.matchAll(/^\s*firstRead:\s*([a-z0-9-]+)\s*$/gm)) {
      if (sourceSkills.has(m[1]) && !SKILLS.includes(m[1])) hints.add(m[1]);
    }
  }
  return hints.size;
}

/** Rules are always-on: a skill named there must exist in the bundle. */
function checkRuleSkillRefs() {
  const problems = [];
  const dir = path.join(TARGET_ROOT, "rules");
  if (!fs.existsSync(dir)) return problems;
  for (const rel of walk(dir)) {
    if (!rel.endsWith(".md")) continue;
    const text = fs.readFileSync(path.join(dir, rel), "utf-8");
    for (const m of text.matchAll(/`([a-z0-9]+(?:-[a-z0-9]+)+)`/g)) {
      const name = m[1];
      if (!fs.existsSync(path.join(TARGET_ROOT, "skills", name, "SKILL.md"))) {
        problems.push(`rules/${rel}: \`${name}\` is not a bundled skill`);
      }
    }
  }
  return problems;
}

function prune(files, expected) {
  const stale = [...files.keys()].filter((rel) => !expected.has(rel));
  for (const rel of stale) fs.rmSync(path.join(TARGET_ROOT, rel), { force: true });
  for (const root of GENERATED_ROOTS) {
    const full = path.join(TARGET_ROOT, root);
    if (!fs.existsSync(full)) continue;
    for (const dir of directoriesDeepestFirst(full)) {
      if (dir !== full && fs.readdirSync(dir).length === 0) fs.rmdirSync(dir);
    }
  }
  return stale;
}

function main() {
  const check = process.argv.slice(2).includes("--check");
  const expected = expectedFiles();
  const refCheck = checkReferences(expected);
  const problems = [...refCheck.problems, ...checkRuleSkillRefs()];
  const notes = refCheck.notes;
  if (problems.length) {
    console.error(`✗ Unresolved references in bundled skills or rules (${problems.length}):`);
    for (const p of problems) console.error(`  - ${p}`);
    process.exit(1);
  }

  const actual = actualFiles();
  const diffs = [];
  for (const [rel, buf] of expected) {
    const cur = actual.get(rel);
    if (!cur || sha256(cur) !== sha256(buf)) diffs.push(rel);
    actual.delete(rel);
  }
  for (const rel of actual.keys()) diffs.push(`${rel} (extra)`);

  if (check) {
    if (diffs.length) {
      console.error(`✗ Antigravity plugin output is stale (${diffs.length} files):`);
      for (const d of diffs) console.error(`  - ${d}`);
      console.error("Run: node scripts/build-from-monorepo.mjs");
      process.exit(1);
    }
    console.log(`✓ In sync with ${MONOREPO} (${expected.size} generated files)`);
    const hints = countRoutingHints(expected);
    if (hints) {
      console.log(`ℹ ${hints} routing hints to skills from the wider pack (not bundled; scope stated in rules/AGENTS.md and README.md)`);
    }
    if (notes.length) {
      console.log(`ℹ ${notes.length} external-skill prose references (not bundled, by design):`);
      for (const n of notes) console.log(`  - ${n}`);
    }
    return;
  }

  for (const [rel, buf] of expected) {
    const out = path.join(TARGET_ROOT, rel);
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, buf);
  }
  const removed = prune(actualFiles(), expected);
  console.log(`✓ Synced ${expected.size} files from ${SOURCE_SKILLS}`);
  if (removed.length) {
    console.log(`✓ Removed ${removed.length} stale file(s):`);
    for (const r of removed) console.log(`  - ${r}`);
  }
}

main();
