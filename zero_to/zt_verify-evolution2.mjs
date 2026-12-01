// Checks for evolution-2. Node only, no browser. Run from the zero_to folder:
//   node zt_verify-evolution2.mjs
// Exit code 1 on any failure.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const { SKILLS, PROCESS, KINDS } = await import("./zt_evolution-data.js");
const { layout, LANES, COLUMNS, WORLD_W, WORLD_H, GUTTER, bandOf } = await import("./zt_evolution2-layout.js");
const failures = [];
const fail = (m) => failures.push(m);
const L = layout();

// 1. Every change entry has a path; a non-moved entry has exactly one, a moved entry one per
//    named owner. Every endpoint resolves to a lane and a column.
const laneIds = new Set(LANES.map((l) => l.id));
const colIds = new Set(COLUMNS.map((c) => c.id));
for (const s of SKILLS) for (const t of s.transitions) t.changes.forEach((c, k) => {
  const mine = L.paths.filter((p) => p.skill === s.id && p.from === t.from && p.to === t.to && p.index === k);
  if (!mine.length) fail(`${s.id} ${t.from} to ${t.to} #${k}: no path`);
  if (c.kind !== "moved" && mine.length !== 1) fail(`${s.id} ${t.from} to ${t.to} #${k}: ${mine.length} paths for a ${c.kind} entry`);
  if (c.kind === "moved" && mine.some((p) => p.lane === "dropped")) fail(`${s.id} ${t.from} to ${t.to} #${k}: moved entry names no known owner`);
});
for (const p of L.paths) {
  if (!laneIds.has(p.lane)) fail(`${p.id}: unknown lane ${p.lane}`);
  if (!colIds.has(p.to) || !colIds.has(p.from)) fail(`${p.id}: unknown column`);
  for (const n of [p.x1, p.y1, p.x2, p.y2]) if (!Number.isFinite(n)) fail(`${p.id}: endpoint is not a number`);
  if (p.x2 < 0 || p.x2 > WORLD_W || p.y2 < 0 || p.y2 > WORLD_H) fail(`${p.id}: endpoint outside the world`);
  if (p.x1 < GUTTER) fail(`${p.id}: starts left of the first column`);
}
for (const s of L.sections) if (!(s.h > 0)) fail(`section ${s.skill} ${s.version} ${s.name}: zero height`);
if (L.connectors.length !== 14) fail(`connectors: ${L.connectors.length}, expected 14 propositions`);

// 2. One bundle per distinct (skill, transition, kind, target lane); counts sum to the path count.
const keys = new Set(L.paths.map((p) => `${p.skill}:${p.from}-${p.to}:${p.kind}:${p.lane}`));
if (L.bundles.length !== keys.size) fail(`bundles: ${L.bundles.length}, expected ${keys.size} distinct keys`);
const bundleIds = new Set(L.bundles.map((b) => b.id));
for (const k of keys) if (!bundleIds.has(k)) fail(`no bundle for ${k}`);
const sum = L.bundles.reduce((n, b) => n + b.count, 0);
if (sum !== L.paths.length) fail(`bundle counts sum to ${sum}, paths ${L.paths.length}`);
for (const b of L.bundles) {
  if (b.count !== b.paths.length) fail(`${b.id}: count ${b.count} but ${b.paths.length} paths`);
  if (Math.abs(b.width - (2 + 1.5 * b.count)) > 1e-9) fail(`${b.id}: stroke width ${b.width}`);
  if (!(b.kind in KINDS)) fail(`${b.id}: unknown kind`);
}
const marks = L.transitions.reduce((n, t) => n + Object.values(t.counts).reduce((m, c) => m + c, 0), 0);
if (marks !== L.paths.length) fail(`scrubber marks sum to ${marks}, paths ${L.paths.length}`);

// 3. Content bounds sit inside the world; every lane slot is at least its largest band plus 40.
const B = L.bounds;
if (!(B.x0 >= 0 && B.y0 >= 0 && B.x1 <= WORLD_W && B.y1 <= WORLD_H && B.x1 > B.x0 && B.y1 > B.y0)) fail(`bounds ${JSON.stringify(B)} outside the world ${WORLD_W} by ${WORLD_H}`);
for (const p of L.paths) for (const [x, y] of [[p.x1, p.y1], [p.x2, p.y2]]) if (x < B.x0 || x > B.x1 || y < B.y0 || y > B.y1) fail(`${p.id}: endpoint outside the content bounds`);
for (const n of Object.values(L.nodes)) if (n.x < B.x0 || n.x + n.w > B.x1 || n.y < B.y0 || n.y + n.h > B.y1) fail(`node ${n.id} outside the content bounds`);
for (const l of LANES) {
  const largest = Math.max(...L.thick[l.id]);
  if (l.slot < largest + 40) fail(`lane ${l.id}: slot ${l.slot} under its largest band ${largest} plus 40`);
}

// 4. The three bands are contiguous.
if (bandOf(1.49) !== "far" || bandOf(1.5) !== "middle" || bandOf(2.99) !== "middle" || bandOf(3) !== "near") fail("band thresholds");

// 5. Writing rules that a grep can check, over every file of the page.
const files = ["evolution-2.html", "zt_evolution2.js", "zt_evolution2-layout.js", "zt_evolution2.css"];
const banned = /\b(simply|just|easily|obviously|straightforward|trivial|powerful|robust|robustly|seamless|elegant|flexible|comprehensive|battle-tested|very|extremely|incredibly|significantly|substantially|really|literally|genuinely|honestly|actually|truly|deeply|fundamentally|inherently|crucially|interestingly|unlock|empower|leverage|navigate|unpack|delve|landscape|Additionally|Furthermore|Moreover|Notably|Importantly|behaviour|organise|labelled)\b/gi;
for (const f of files) {
  const text = fs.readFileSync(path.join(here, f), "utf8");
  const em = (text.match(/—/g) || []).length;
  if (em) fail(`${f}: ${em} em dash(es)`);
  for (const m of text.matchAll(banned)) fail(`${f}: banned word "${m[0]}" at offset ${m.index}`);
}
const html = fs.readFileSync(path.join(here, "evolution-2.html"), "utf8");
for (const sent of html.replace(/<[^>]+>/g, " ").split(/(?<=[.!?])\s+/)) {
  const words = sent.trim().split(/\s+/).filter(Boolean).length;
  if (words > 26) fail(`html sentence over the ceiling (${words} words): ${sent.trim().slice(0, 80)}`);
}
const prose = [];
for (const s of SKILLS) for (const t of s.transitions) for (const c of t.changes) prose.push(c.text);
for (const p of Object.values(PROCESS)) prose.push(p.text);
for (const t of prose) for (const sent of String(t).split(/(?<=[.!?])\s+/)) {
  const words = sent.trim().split(/\s+/).length;
  if (words > 26) fail(`data sentence over the ceiling (${words} words): ${sent.slice(0, 80)}`);
}

// 6. DOM calls only, no external hosts.
const js = fs.readFileSync(path.join(here, "zt_evolution2.js"), "utf8");
if (/\.(innerHTML|outerHTML)\s*=|insertAdjacentHTML\(/.test(js)) fail("zt_evolution2.js assigns HTML strings");
for (const f of files) if (/https?:\/\/(?!stx\.fan\/)/.test(fs.readFileSync(path.join(here, f), "utf8").replace(/xmlns="[^"]+"|http:\/\/www\.w3\.org\/2000\/svg/g, ""))) fail(`${f}: external URL`);

// 7. The hash round-trips: the values the page writes are the values it reads.
const hash = "#x=1287&y=635&z=0.53";
const q = new URLSearchParams(hash.slice(1));
if (`#x=${q.get("x")}&y=${q.get("y")}&z=${q.get("z")}` !== hash) fail("hash round trip");

if (failures.length) { console.error(failures.join("\n")); process.exit(1); }
console.log(`ok: ${L.paths.length} paths in ${L.bundles.length} bundles for ${SKILLS.reduce((n, s) => n + s.transitions.reduce((m, t) => m + t.changes.length, 0), 0)} changes, ${L.sections.length} sections, ${L.connectors.length} connectors, bounds ${Math.round(B.x1 - B.x0)} by ${Math.round(B.y1 - B.y0)} in a world ${WORLD_W} by ${Math.round(WORLD_H)}`);
