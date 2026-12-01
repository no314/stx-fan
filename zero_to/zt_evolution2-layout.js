// Layout for evolution-2: turns zt_evolution-data.js into world coordinates. Pure, no DOM, so the
// Node harness can import it. All numbers are world units; the camera scales them on screen.
// The gutter text is sized in world units so its wrapping is decided here and checked in Node.
import { CONCEPTS, LINKS, SKILLS } from "./zt_evolution-data.js";

export const COLUMNS = [
  { id: "original", label: "Original", when: "Before Signer Sidekick" },
  { id: "revised", label: "Revised", when: "After Signer Sidekick" },
  { id: "v1", label: "zero_to v1", when: "First zero_to builds" },
  { id: "v2", label: "zero_to v2", when: "2026-09-05" },
  { id: "v3", label: "zero_to v3", when: "2026-10-19" }
];

export const GUTTER = 320;   // the process block and the lane names live left of the first column
export const COL_W = 160;    // a version band is 160 wide; the gaps between columns carry the paths
export const TOP = 110;      // column headers sit above this line
export const NODE_X = 8, NODE_W = 180, NODE_H = 52;
export const NAME_RIGHT = 304;   // lane names end here; the lane arcs run between 306 and 316
export const LABEL_W = 104;      // widest gutter phrase block
export const FONT = { node: 16, nodeSub: 11, lane: 16, laneSub: 10.5, phrase: 12 };
const LINE = 1.2;                // line height as a multiple of the font size
const CHAR = 0.52;               // mean glyph advance of the sans face, in em

export function colIndex(id) { return COLUMNS.findIndex((c) => c.id === id); }

// Band thickness: a version's word count scaled so the largest version is 220 units, never under 28.
const MAX_WORDS = Math.max(...SKILLS.flatMap((s) => s.versions.map((v) => v.words)));
export const MAX_THICK = 220, MIN_THICK = 28;
export const STORE_THICK = 16, LINE_THICK = 4;
export function wordsToThick(words) { return Math.max(MIN_THICK, (words / MAX_WORDS) * MAX_THICK); }

// Lanes top to bottom. A skill lane's slot is its largest band plus 60; a store lane's slot is 60;
// writing-rules and dropped are 44.
const LANE_DEFS = [
  { id: "writing", label: "writing-rules", sub: "the floor for all text", kind: "external" },
  { id: "static-first-architecture", label: "static-first-architecture", sub: "build, imports, harness", kind: "skill" },
  { id: "stacks-dapp-architecture", label: "stacks-dapp-architecture", sub: "tier, wallets, windows", kind: "skill" },
  { id: "stacks-labs-dapp-design", label: "stacks-labs-dapp-design", sub: "look, layout, voice", kind: "skill" },
  { id: "candidates", label: "candidates", sub: "rules seen in one app", kind: "store" },
  { id: "references", label: "reference files", sub: "facts, stories, assets", kind: "store" },
  { id: "dropped", label: "dropped", sub: "left every skill", kind: "exit" }
];
const bySkill = Object.fromEntries(SKILLS.map((s) => [s.id, s]));
function slotOf(l) {
  if (l.kind === "skill") return Math.max(...bySkill[l.id].versions.map((v) => wordsToThick(v.words))) + 60;
  if (l.kind === "store") return 60;
  return 44;
}
export const LANES = LANE_DEFS.map((l) => ({ ...l, slot: slotOf(l) }));
export const WORLD_H = TOP + LANES.reduce((n, l) => n + l.slot, 0) + 30;

// Which lane a change lands in, read from its kind. A moved entry names its new owners in its
// text, so the targets are read from the text; the data module carries no target field.
const OWNER_WORDS = [
  ["stacks-dapp-architecture", /stacks-dapp-architecture|dapp skill/i],
  ["static-first-architecture", /static-first/i],
  ["stacks-labs-dapp-design", /stacks-labs-dapp-design|design skill/i],
  ["writing", /writing-rules/i]
];
export function targetsOf(change, skillId) {
  switch (change.kind) {
    case "candidate": return ["candidates"];
    case "reference": return ["references"];
    case "dropped": return ["dropped"];
    case "moved": {
      const t = OWNER_WORDS.filter(([id, re]) => id !== skillId && re.test(change.text)).map(([id]) => id);
      return t.length ? t : ["dropped"];
    }
    default: return [skillId];
  }
}

// The gap after a column grows with the number of bundles that cross it: 110 units plus 9 per
// bundle, so the v2 to v3 gap has room for its labels.
function bundlesAfter(colId) {
  const keys = new Set();
  for (const s of SKILLS) for (const t of s.transitions) if (t.from === colId) for (const c of t.changes) for (const lane of targetsOf(c, s.id)) keys.add(`${s.id}:${c.kind}:${lane}`);
  return keys.size;
}
export const GAPS = COLUMNS.slice(0, -1).map((c) => 110 + 9 * bundlesAfter(c.id));
export const COL_X = GAPS.reduce((xs, g) => (xs.push(xs[xs.length - 1] + COL_W + g), xs), [GUTTER]);
export function colX(i) { return COL_X[i]; }          // left edge of column i
export const SPAN_X0 = GUTTER, SPAN_X1 = colX(COLUMNS.length - 1) + COL_W;   // the columns' extent
export const WORLD_W = SPAN_X1 + 40;

// Text helpers for the gutter. Widths are estimated from the character count; the page draws a
// background box from the measured text, so the estimate only decides the wrapping.
export function wrapWords(text, maxChars) {
  const lines = [];
  let cur = "";
  for (const w of text.split(/\s+/)) {
    if (cur && (cur + " " + w).length > maxChars) { lines.push(cur); cur = w; } else cur = cur ? cur + " " + w : w;
  }
  if (cur) lines.push(cur);
  return lines;
}
// Lane names break after a hyphen once they pass 13 characters.
export function nameLines(label) {
  if (label.length <= 13) return [label];
  const parts = label.split(/(?<=-)/);
  const lines = [];
  let cur = "";
  for (const p of parts) {
    if (cur && (cur + p).length > 13) { lines.push(cur); cur = p; } else cur += p;
  }
  if (cur) lines.push(cur);
  return lines;
}
const phraseChars = Math.floor(LABEL_W / (CHAR * FONT.phrase));
const blockH = (lines, size) => lines.length * size * LINE;

// Build the whole scene once.
export function layout() {
  const laneTop = {}, laneMid = {}, laneOf = {};
  let y = TOP;
  for (const l of LANES) { laneTop[l.id] = y; laneMid[l.id] = y + l.slot / 2; laneOf[l.id] = l; y += l.slot; }
  const laneBottom = y;

  // Thickness of every lane at every column.
  const thick = {};
  for (const l of LANES) thick[l.id] = COLUMNS.map(() => 0);
  for (const s of SKILLS) for (const v of s.versions) thick[s.id][colIndex(v.id)] = wordsToThick(v.words);
  const landings = {};
  for (const s of SKILLS) for (const t of s.transitions) for (const c of t.changes) {
    for (const lane of targetsOf(c, s.id)) {
      if (bySkill[lane]) continue;
      const key = lane + ":" + t.to;
      landings[key] = (landings[key] || 0) + 1;
    }
  }
  for (const l of LANES) {
    if (l.kind === "skill") continue;
    COLUMNS.forEach((c, i) => {
      const n = landings[l.id + ":" + c.id] || 0;
      thick[l.id][i] = l.id === "writing" ? LINE_THICK : n ? (l.kind === "store" ? STORE_THICK : LINE_THICK) : 0;
    });
  }
  // Rects per lane per column, centered in the slot.
  const rect = {};
  for (const l of LANES) rect[l.id] = COLUMNS.map((c, i) => {
    const h = thick[l.id][i];
    return h ? { x: colX(i), y: laneMid[l.id] - h / 2, w: COL_W, h } : null;
  });
  // A dotted spine from the gutter to the first band of each lane, so the name meets its lane.
  const spines = LANES.map((l) => {
    const first = rect[l.id].find(Boolean);
    return { lane: l.id, x1: GUTTER, x2: first ? first.x : colX(COLUMNS.length - 1), y: laneMid[l.id] };
  });

  // Sections inside each skill version, stacked top to bottom.
  const sections = [];
  for (const s of SKILLS) for (const v of s.versions) {
    const r = rect[s.id][colIndex(v.id)];
    const total = v.sections.reduce((n, [, w]) => n + w, 0) || 1;
    let yy = r.y;
    for (const [name, words] of v.sections) {
      const h = (words / total) * r.h;
      sections.push({ skill: s.id, version: v.id, name, words, x: r.x, y: yy, w: r.w, h, candidate: name === "Candidates" });
      yy += h;
    }
  }

  // Paths: one per change per target lane. Start points spread down the source band in data
  // order; end points spread down the target band among everything landing there.
  const paths = [];
  for (const s of SKILLS) for (const t of s.transitions) {
    const i = colIndex(t.from), j = colIndex(t.to);
    const from = rect[s.id][i];
    const n = t.changes.length;
    t.changes.forEach((c, k) => {
      const y1 = from.y + ((k + 0.5) / n) * from.h;
      for (const lane of targetsOf(c, s.id)) {
        paths.push({ id: `${s.id}:${t.from}-${t.to}:${k}:${lane}`, skill: s.id, from: t.from, to: t.to, index: k, kind: c.kind, text: c.text, lane, x1: from.x + from.w, y1, col: j, title: t.title });
      }
    });
  }
  const groups = {};
  for (const p of paths) (groups[p.lane + ":" + p.to] ||= []).push(p);
  for (const [key, list] of Object.entries(groups)) {
    const [lane, ver] = key.split(":");
    const r = rect[lane][colIndex(ver)];
    list.sort((a, b) => a.y1 - b.y1);
    list.forEach((p, k) => { p.x2 = r.x; p.y2 = r.y + ((k + 0.5) / list.length) * r.h; });
  }
  const cubic = (x1, y1, x2, y2) => {
    const dx = Math.max(60, (x2 - x1) * 0.5);
    return `M${x1},${y1} C${x1 + dx},${y1} ${x2 - dx},${y2} ${x2},${y2}`;
  };
  const cubicPoint = (x1, y1, x2, y2, t) => {
    const dx = Math.max(60, (x2 - x1) * 0.5), u = 1 - t;
    const bx = [x1, x1 + dx, x2 - dx, x2], by = [y1, y1, y2, y2];
    const f = (c) => u * u * u * c[0] + 3 * u * u * t * c[1] + 3 * u * t * t * c[2] + t * t * t * c[3];
    return { x: f(bx), y: f(by) };
  };
  for (const p of paths) p.d = cubic(p.x1, p.y1, p.x2, p.y2);

  // Bundles: one per (skill, transition, kind, target lane). A bundle runs from the mean start
  // of its paths to their mean end, so it sits where its paths split out.
  const bundleMap = new Map();
  for (const p of paths) {
    const key = `${p.skill}:${p.from}-${p.to}:${p.kind}:${p.lane}`;
    if (!bundleMap.has(key)) bundleMap.set(key, { id: key, skill: p.skill, from: p.from, to: p.to, kind: p.kind, lane: p.lane, col: p.col, paths: [], title: p.title });
    bundleMap.get(key).paths.push(p.id);
    p.bundle = key;
  }
  const bundles = [...bundleMap.values()];
  const byId = Object.fromEntries(paths.map((p) => [p.id, p]));
  for (const b of bundles) {
    const ps = b.paths.map((id) => byId[id]);
    b.count = ps.length;
    b.x1 = ps[0].x1; b.x2 = ps[0].x2;
    b.y1 = ps.reduce((n, p) => n + p.y1, 0) / ps.length;
    b.y2 = ps.reduce((n, p) => n + p.y2, 0) / ps.length;
    b.d = cubic(b.x1, b.y1, b.x2, b.y2);
    b.width = 2 + 1.5 * b.count;
    b.mx = (b.x1 + b.x2) / 2; b.my = (b.y1 + b.y2) / 2;
  }
  // Labels of bundles in one transition pair take turns at three points along the path (20, 50
  // and 80 percent). A label that would cover one placed earlier moves down until it is clear;
  // boxes are estimated at 9.5 units per character and 20 units tall.
  const pairs = {};
  for (const b of bundles) (pairs[b.from + "-" + b.to] ||= []).push(b);
  const slots = [0.5, 0.2, 0.8];
  const LH = 20, LC = 9.5;
  for (const list of Object.values(pairs)) {
    list.sort((a, c) => a.my - c.my);
    const placed = [];
    list.forEach((b, k) => {
      const pt = cubicPoint(b.x1, b.y1, b.x2, b.y2, slots[k % slots.length]);
      const w = `${b.count} ${b.kind}`.length * LC;
      let y = pt.y;
      const hits = () => placed.find((q) => Math.abs(q.x - pt.x) < (q.w + w) / 2 && Math.abs(q.y - y) < LH);
      for (let guard = 0, h = hits(); h && guard < 40; guard++, h = hits()) y = h.y + LH;
      b.lx = pt.x; b.ly = y;
      placed.push({ x: pt.x, y, w });
    });
  }
  // Counts per kind for every transition pair, for the scrubber marks.
  const transitions = COLUMNS.slice(0, -1).map((c, i) => {
    const counts = {};
    for (const b of bundles) if (b.from === c.id) counts[b.kind] = (counts[b.kind] || 0) + b.count;
    return { from: c.id, to: COLUMNS[i + 1].id, counts };
  });

  // The process block in the gutter: PRD, apps, capture and merge as a vertical chain. Node
  // centers follow the lanes they talk to.
  const nodes = {};
  const centers = {
    prd: TOP + 40,
    apps: laneTop["stacks-dapp-architecture"] + 12,
    merge: laneTop.candidates - 45
  };
  centers.capture = (centers.apps + centers.merge) / 2;
  for (const id of ["prd", "apps", "capture", "merge"]) {
    const c = CONCEPTS.find((x) => x.id === id);
    nodes[id] = { ...c, x: NODE_X, y: centers[id] - NODE_H / 2, w: NODE_W, h: NODE_H, cx: NODE_X + NODE_W / 2, cy: centers[id] };
  }

  // Lane names: right-aligned blocks at the lane center, name lines then the sub line.
  const names = LANES.map((l) => {
    const lines = nameLines(l.label);
    const h = blockH(lines, FONT.lane) + FONT.laneSub * LINE;
    return { lane: l.id, lines, sub: l.sub, x: NAME_RIGHT, y: laneMid[l.id] - h / 2, h, w: Math.max(...lines.map((s) => s.length), l.sub.length * (FONT.laneSub / FONT.lane)) * CHAR * FONT.lane };
  });
  const nameOf = Object.fromEntries(names.map((n) => [n.lane, n]));

  // Connectors: the 14 propositions. Node to node runs down the node column; node to lane runs
  // to the lane spine behind the name block; lane to lane is an arc beside the names.
  const connectors = [];
  const labelY = {
    "are built with": laneTop["stacks-dapp-architecture"] - 48,
    "proposes the next version of": laneTop["stacks-labs-dapp-design"] + 57,
    "parks single-app rules in": laneTop.candidates - 47,
    "moves numbers and stories to": laneTop.candidates - 9
  };
  const seen = new Set();
  const ARC_X = NAME_RIGHT + 4;
  for (const l of LINKS) {
    const a = nodes[l.from], b = nodes[l.to];
    const lines = wrapWords(l.phrase, phraseChars);
    if (a && b) {
      const my = (a.y + a.h + b.y) / 2;
      connectors.push({ phrase: l.phrase, lines, kind: "process", d: `M${a.cx},${a.y + a.h} L${b.cx},${b.y}`, lx: a.cx, ly: my - blockH(lines, FONT.phrase) / 2, anchor: "middle", label: true });
    } else if (a && laneOf[l.to]) {
      const x2 = GUTTER - 2, y2 = laneMid[l.to];
      const cx = (a.x + a.w + x2) / 2;
      const label = !seen.has(l.phrase);
      seen.add(l.phrase);
      connectors.push({ phrase: l.phrase, lines, kind: l.from === "merge" ? "merge" : "apps", d: `M${a.x + a.w},${a.cy} C${cx},${a.cy} ${cx},${y2} ${x2},${y2}`, lx: (NODE_X + NODE_W + NAME_RIGHT) / 2, ly: labelY[l.phrase] - blockH(lines, FONT.phrase) / 2, anchor: "middle", label });
    } else if (laneOf[l.from] && laneOf[l.to]) {
      const na = nameOf[l.from], nb = nameOf[l.to];
      const down = nb.y > na.y;
      const y1 = down ? na.y + na.h + 2 : na.y - 2, y2 = down ? nb.y - 2 : nb.y + nb.h + 2;
      const my = (y1 + y2) / 2;
      connectors.push({ phrase: l.phrase, lines, kind: "lane", d: `M${ARC_X},${y1} Q${ARC_X + 14},${my} ${ARC_X},${y2}`, lx: (NODE_X + NODE_W + NAME_RIGHT) / 2, ly: my - blockH(lines, FONT.phrase) / 2, anchor: "middle", label: true });
    }
  }

  // Content bounds: everything the far band must show.
  const bounds = { x0: 0, y0: TOP - 64, x1: colX(COLUMNS.length - 1) + COL_W + 8, y1: laneBottom + 6 };

  return { laneTop, laneMid, rect, thick, spines, sections, paths, bundles, transitions, nodes, names, connectors, bounds };
}

// The band of detail a scale shows. Far: lanes and bundles. Middle: paths and sections. Near: rule text.
export function bandOf(scale) { return scale < 1.5 ? "far" : scale < 3 ? "middle" : "near"; }
