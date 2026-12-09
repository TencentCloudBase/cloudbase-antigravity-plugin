#!/usr/bin/env node

/**
 * Sync the three bundled skills from the CloudBase-MCP monorepo into this
 * Antigravity plugin, so the plugin is a build output and never hand-edited.
 *
 * Usage:
 *   node scripts/build-from-monorepo.mjs           Rebuild skills/ + assets/logo.png
 *   node scripts/build-from-monorepo.mjs --check   Fail if the output is stale
 *
 * Only skills/ and assets/logo.png are generated. plugin.json, mcp_config.json,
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

const SKILLS = ["cloudbase", "cloudbase-mcp", "minimal-web-baas-demo"];
const SKIP = new Set([".DS_Store", ".gitkeep"]);

function walk(dir, base = "") {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP.has(entry.name)) continue;
    const rel = base ? `${base}/${entry.name}` : entry.name;
    const full = path.join(dir, rel);
    if (entry.isDirectory()) out.push(...walk(full, rel));
    else if (entry.isFile()) out.push(rel);
  }
  return out.sort();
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
    const fm = line.match(/^([A-Za-z_][A-Za-z0-9_-]*):\s*(.*)$/);
    if (fm) fields[fm[1]] = fm[2];
  }
  if (!fields.name || !fields.description) {
    throw new Error(`SKILL.md for ${skillName} is missing name or description`);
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

function actualFiles() {
  const files = new Map();
  for (const rel of ["skills", "assets/logo.png"]) {
    const full = path.join(TARGET_ROOT, rel);
    if (!fs.existsSync(full)) continue;
    if (fs.statSync(full).isDirectory()) {
      for (const sub of fs.readdirSync(full)) {
        const d = path.join(full, sub);
        if (!fs.statSync(d).isDirectory() || !SKILLS.includes(sub)) continue;
        for (const r of walk(d)) files.set(`skills/${sub}/${r}`, fs.readFileSync(path.join(d, r)));
      }
    } else files.set(rel, fs.readFileSync(full));
  }
  return files;
}

function main() {
  const check = process.argv.slice(2).includes("--check");
  const expected = expectedFiles();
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
    return;
  }

  for (const [rel, buf] of expected) {
    const out = path.join(TARGET_ROOT, rel);
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, buf);
  }
  // Drop skills that are no longer part of the bundle.
  const skillsDir = path.join(TARGET_ROOT, "skills");
  for (const sub of fs.readdirSync(skillsDir)) {
    if (!SKILLS.includes(sub)) fs.rmSync(path.join(skillsDir, sub), { recursive: true, force: true });
  }
  console.log(`✓ Synced ${expected.size} files from ${SOURCE_SKILLS}`);
}

main();
