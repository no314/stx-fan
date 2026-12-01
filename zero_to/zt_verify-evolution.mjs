// Checks for the skill evolution page. Node only, no browser. Run from the zero_to folder:
//   node zt_verify-evolution.mjs
// Exit code 1 on any failure.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const { CONCEPTS, LINKS, OWNERSHIP, SKILLS, PROCESS } = await import("./zt_evolution-data.js");
const failures = [];
const fail = (m) => failures.push(m);

// 1. The concept map stays under the limit the brief set, and every link names two known concepts.
if (CONCEPTS.length > 10) fail(`concepts: ${CONCEPTS.length}, limit 10`);
const ids = new Set(CONCEPTS.map((c) => c.id));
for (const l of LINKS) {
  if (!ids.has(l.from)) fail(`link from unknown concept ${l.from}`);
  if (!ids.has(l.to)) fail(`link to unknown concept ${l.to}`);
  if (!l.phrase) fail(`link ${l.from} to ${l.to} has no phrase`);
}

// 2. Every transition joins two adjacent versions of its skill, and every version has a file.
for (const s of SKILLS) {
  const order = s.versions.map((v) => v.id);
  for (const t of s.transitions) {
    const a = order.indexOf(t.from), b = order.indexOf(t.to);
    if (a < 0 || b !== a + 1) fail(`${s.id}: transition ${t.from} to ${t.to} is not between adjacent versions`);
    if (!t.changes.length) fail(`${s.id}: transition ${t.from} to ${t.to} has no changes`);
  }
  for (const v of s.versions) {
    if (!v.file) fail(`${s.id} ${v.id}: no file`);
    else if (!fs.existsSync(path.join(here, v.file))) fail(`${s.id} ${v.id}: missing ${v.file} in this folder`);
    if (!Number.isInteger(v.words) || v.words <= 0) fail(`${s.id} ${v.id}: bad word count`);
    if (!v.sections.length) fail(`${s.id} ${v.id}: no sections`);
  }
}
const labels = new Set(CONCEPTS.map((c) => c.label));
for (const o of OWNERSHIP) if (!ids.has(o.owner) && !labels.has(o.owner)) fail(`ownership row "${o.topic}" names unknown owner ${o.owner}`);

// 3. Writing rules that a grep can check: no em dashes, no banned filler or hype, sentence ceiling.
const files = ["evolution.html", "zt_evolution.js", "zt_evolution-data.js", "zt_evolution.css"];
const banned = /\b(simply|just|easily|obviously|straightforward|trivial|powerful|robust|robustly|seamless|elegant|flexible|comprehensive|battle-tested|very|extremely|incredibly|significantly|substantially|really|literally|genuinely|honestly|actually|truly|deeply|fundamentally|inherently|crucially|interestingly|unlock|empower|leverage|navigate|unpack|delve|landscape|Additionally|Furthermore|Moreover|Notably|Importantly|behaviour|organise|labelled)\b/gi;
for (const f of files) {
  const text = fs.readFileSync(path.join(here, f), "utf8");
  const em = (text.match(/\u2014/g) || []).length;
  if (em) fail(`${f}: ${em} em dash(es)`);
  for (const m of text.matchAll(banned)) fail(`${f}: banned word "${m[0]}" at offset ${m.index}`);
}
const prose = [];
for (const s of SKILLS) {
  prose.push(s.owns);
  for (const v of s.versions) prose.push(v.summary);
  for (const t of s.transitions) { prose.push(t.intro); for (const c of t.changes) prose.push(c.text); }
}
for (const p of Object.values(PROCESS)) prose.push(p.text);
for (const t of prose) for (const sent of String(t).split(/(?<=[.!?])\s+/)) {
  const words = sent.trim().split(/\s+/).length;
  if (words > 26) fail(`sentence over the ceiling (${words} words): ${sent.slice(0, 80)}`);
}

// 4. The page uses DOM calls only.
const js = fs.readFileSync(path.join(here, "zt_evolution.js"), "utf8");
if (/\.(innerHTML|outerHTML)\s*=|insertAdjacentHTML\(/.test(js)) fail("zt_evolution.js assigns HTML strings");

if (failures.length) { console.error(failures.join("\n")); process.exit(1); }
console.log(`ok: ${CONCEPTS.length} concepts, ${LINKS.length} links, ${SKILLS.length} skills, ${SKILLS.reduce((n, s) => n + s.transitions.length, 0)} transitions, ${prose.length} prose strings`);
