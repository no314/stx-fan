// Skill evolution page: three zoom levels over one data module. Everything is built with DOM
// calls, never innerHTML from data. State lives in the URL hash so a view can be linked.
import { initSite, el, link } from "./zt_site.js";
import { CONCEPTS, LINKS, OWNERSHIP, SKILLS, PROCESS, KINDS } from "./zt_evolution-data.js";

const SVG = "http://www.w3.org/2000/svg";
const MAX_WORDS = Math.max(...SKILLS.flatMap((s) => s.versions.map((v) => v.words)));

// Fixed layout for the map: four columns, three rows, nodes 230 by 72. Positions are centers.
const POS = {
  prd: [140, 80], apps: [480, 80], capture: [820, 80],
  "static-first-architecture": [140, 285], "stacks-dapp-architecture": [480, 285], "stacks-labs-dapp-design": [820, 285], writing: [1160, 285],
  candidates: [140, 490], merge: [480, 490], references: [820, 490]
};
const NODE_W = 230, NODE_H = 72;
// Where a phrase sits along its edge, as a fraction from the source. Default is the midpoint;
// "feeds" moves toward capture so it clears the phrase between the two skills it crosses.
const LABEL_AT = { "capture>merge": 0.24 };
const WRAP = 17;

// Greedy word wrap so a phrase fits the gap between two nodes.
function wrap(s) {
  const lines = [];
  let cur = "";
  for (const w of s.split(" ")) {
    if (cur && (cur + " " + w).length > WRAP) { lines.push(cur); cur = w; } else cur = cur ? cur + " " + w : w;
  }
  if (cur) lines.push(cur);
  return lines;
}

function svgEl(tag, attrs, text) {
  const e = document.createElementNS(SVG, tag);
  for (const [k, v] of Object.entries(attrs || {})) e.setAttribute(k, v);
  if (text !== undefined) e.textContent = text;
  return e;
}

// Point on a node's border in the direction of another center, so arrows start and end at edges.
function edgePoint(from, to) {
  const [fx, fy] = POS[from], [tx, ty] = POS[to];
  const dx = tx - fx, dy = ty - fy;
  const sx = NODE_W / 2 / Math.abs(dx || 1e-9), sy = NODE_H / 2 / Math.abs(dy || 1e-9);
  const s = Math.min(sx, sy);
  return [fx + dx * s, fy + dy * s];
}

function renderMap(svg, onSkill) {
  const defs = svgEl("defs");
  const marker = svgEl("marker", { id: "arrow", viewBox: "0 0 10 10", refX: "9", refY: "5", markerWidth: "7", markerHeight: "7", orient: "auto-start-reverse" });
  marker.appendChild(svgEl("path", { d: "M0,0 L10,5 L0,10 z", fill: "var(--border-primary)" }));
  defs.appendChild(marker);
  svg.appendChild(defs);

  const edges = svgEl("g", { class: "edges" });
  const labels = svgEl("g", { class: "labels" });
  LINKS.forEach((l, i) => {
    const [x1, y1] = edgePoint(l.from, l.to);
    const [x2, y2] = edgePoint(l.to, l.from);
    const path = svgEl("path", { class: "edge" + (l.to.startsWith("stacks") || l.to.startsWith("static") ? " skill-edge" : ""), d: `M${x1},${y1} L${x2},${y2}` });
    edges.appendChild(path);
    // Label on the line, wrapped to fit the gap; arrows that share a source and a phrase share one label.
    const dup = LINKS.findIndex((o) => o.from === l.from && o.phrase === l.phrase) !== i;
    if (dup) return;
    const at = LABEL_AT[l.from + ">" + l.to] ?? 0.5;
    const mx = x1 + (x2 - x1) * at, my = y1 + (y2 - y1) * at;
    const lines = wrap(l.phrase);
    const lh = 14, maxLen = Math.max(...lines.map((s) => s.length));
    // A horizontal arrow keeps its line visible: the label block ends 6px above it.
    const horizontal = Math.abs(y1 - y2) < 2;
    const top = horizontal ? my - lines.length * lh - 6 : my - (lines.length * lh) / 2;
    const t = svgEl("text", { class: "phrase", x: mx, "text-anchor": "middle" });
    lines.forEach((s, n) => t.appendChild(svgEl("tspan", { x: mx, y: top + lh * n + 10 }, s)));
    const bg = svgEl("rect", { class: "phrase-bg", x: mx - maxLen * 3.3 - 5, y: top - 2, width: maxLen * 6.6 + 10, height: lines.length * lh + 4, rx: 3 });
    labels.append(bg, t);
  });
  svg.appendChild(edges);

  const nodes = svgEl("g", { class: "nodes" });
  for (const c of CONCEPTS) {
    const [cx, cy] = POS[c.id];
    const g = svgEl("g", { class: "node " + c.kind, transform: `translate(${cx - NODE_W / 2},${cy - NODE_H / 2})` });
    g.appendChild(svgEl("rect", { width: NODE_W, height: NODE_H }));
    g.appendChild(svgEl("text", { class: "label", x: NODE_W / 2, y: 31, "text-anchor": "middle" }, c.label));
    g.appendChild(svgEl("text", { class: "sub", x: NODE_W / 2, y: 51, "text-anchor": "middle" }, c.sub));
    if (c.kind === "skill") {
      g.setAttribute("tabindex", "0");
      g.setAttribute("role", "button");
      g.setAttribute("aria-label", "Zoom in to " + c.label);
      const go = () => onSkill(c.id);
      g.addEventListener("click", go);
      g.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); } });
    }
    nodes.appendChild(g);
  }
  svg.appendChild(nodes);
  svg.appendChild(labels);
}

function renderOwners(table, onSkill) {
  const tbody = table.querySelector("tbody");
  for (const o of OWNERSHIP) {
    const tr = el("tr");
    tr.appendChild(el("td", null, o.topic));
    const td = el("td", "owner");
    const skill = SKILLS.find((s) => s.id === o.owner);
    if (skill) {
      const b = el("button", null, o.owner);
      b.type = "button";
      b.addEventListener("click", () => onSkill(o.owner));
      td.appendChild(b);
    } else td.textContent = o.owner;
    tr.appendChild(td);
    tbody.appendChild(tr);
  }
}

function renderProcess(root) {
  for (const p of PROCESS) {
    const card = el("div", "card");
    card.appendChild(el("h3", null, p.title));
    card.appendChild(el("p", "meta", "since " + p.since));
    card.appendChild(el("p", null, p.text));
    card.appendChild(link(p.file, "Read the skill text"));
    root.appendChild(card);
  }
}

function fmt(n) { return n.toLocaleString("en-US"); }

function renderSkill(root, skill, onChange) {
  root.replaceChildren();
  const head = el("div", "skill-head");
  head.appendChild(el("h2", null, skill.title));
  head.appendChild(el("p", "owns", skill.owns));
  root.appendChild(head);

  const list = el("div", "timeline");
  const versions = [...skill.versions].reverse();
  versions.forEach((v, i) => {
    const card = el("article", "vcard");
    const id = el("div", "vid");
    id.appendChild(el("div", "vlabel", v.label));
    id.appendChild(el("div", "vwhen", v.date ? v.when + ", " + v.date : v.when));
    const w = el("div", "vwords");
    w.append(el("span", "n", fmt(v.words)), el("span", "u", "words"));
    id.appendChild(w);
    const bar = el("div", "vbar");
    const fill = el("i");
    fill.style.width = Math.round((v.words / MAX_WORDS) * 100) + "%";
    bar.appendChild(fill);
    id.appendChild(bar);
    id.appendChild(link(v.file, "Read this version", "vlink"));
    card.appendChild(id);
    card.appendChild(el("p", "vsum", v.summary));
    const secs = el("ul", "vsecs");
    const maxSec = Math.max(...v.sections.map((s) => s[1]));
    for (const [name, words] of v.sections) {
      const li = el("li", name === "Candidates" ? "cand" : null);
      li.appendChild(el("span", "sn", name));
      const sb = el("span", "sb");
      const si = el("i");
      si.style.width = Math.round((words / maxSec) * 100) + "%";
      sb.appendChild(si);
      li.append(sb, el("span", "sw", String(words)));
      secs.appendChild(li);
    }
    card.appendChild(secs);
    list.appendChild(card);

    if (i < versions.length - 1) {
      const older = versions[i + 1];
      const t = skill.transitions.find((x) => x.from === older.id && x.to === v.id);
      const chip = el("button", "tchip");
      chip.type = "button";
      chip.appendChild(el("span", "tarrow", "\u2191"));
      chip.appendChild(el("span", "ttitle", t.title));
      chip.appendChild(el("span", "tfrom", older.label + " to " + v.label));
      chip.appendChild(el("span", "tcount", t.changes.length + (t.changes.length === 1 ? " change" : " changes")));
      const d = v.words - older.words;
      chip.appendChild(el("span", "delta", (d >= 0 ? "+" : "") + fmt(d) + " words"));
      chip.appendChild(el("span", "arrow", "zoom in"));
      chip.setAttribute("aria-label", "Zoom in to the change from " + older.label + " to " + v.label);
      chip.addEventListener("click", () => onChange(skill.id, t));
      list.appendChild(chip);
    }
  });
  root.appendChild(list);
  root.appendChild(el("p", "legend", "The newest version is at the top. The bar between two versions names the change that produced the upper one; click it for every rule that moved. Word bars compare body words across every version of every skill; the longest, stacks-dapp-architecture v2, is the full width. Section bars compare sections inside one version."));
}

function renderChange(root, skill, t) {
  root.replaceChildren();
  const from = skill.versions.find((v) => v.id === t.from);
  const to = skill.versions.find((v) => v.id === t.to);
  const head = el("div", "change-head");
  head.appendChild(el("h2", null, t.title));
  head.appendChild(el("p", "ctag", skill.title + ": " + from.label + " to " + to.label + (to.date ? ", " + to.date : "") + ", " + fmt(from.words) + " to " + fmt(to.words) + " words"));
  head.appendChild(el("p", "cintro", t.intro));
  root.appendChild(head);

  const counts = el("div", "counts");
  const byKind = {};
  for (const c of t.changes) byKind[c.kind] = (byKind[c.kind] || 0) + 1;
  for (const k of Object.keys(KINDS)) {
    if (!byKind[k]) continue;
    counts.appendChild(el("span", "badge k-" + k, byKind[k] + " " + KINDS[k].toLowerCase()));
  }
  root.appendChild(counts);

  const list = el("ol", "changes");
  for (const c of t.changes) {
    const li = el("li");
    li.appendChild(el("span", "kind k-" + c.kind, KINDS[c.kind]));
    li.appendChild(el("p", "text", c.text));
    list.appendChild(li);
  }
  root.appendChild(list);

  const links = el("div", "change-links");
  links.appendChild(link(from.file, "Read " + from.label));
  links.appendChild(link(to.file, "Read " + to.label));
  if (t.to === "v3") links.appendChild(link("https://github.com/no314/stx-fan/tree/main/zero_to", "The v3 reference files beside this page"));
  root.appendChild(links);
}

// State and navigation. Level 1 is the map, 2 one skill, 3 one change.
const views = {
  system: document.getElementById("view-system"),
  skill: document.getElementById("view-skill"),
  change: document.getElementById("view-change")
};
const crumbs = document.getElementById("crumbs");
const levelEl = document.getElementById("level");
const zoomOut = document.getElementById("zoom-out");
let state = { skill: null, t: null };

function show(name) {
  for (const [k, v] of Object.entries(views)) v.hidden = k !== name;
}

function crumb(text, onClick) {
  const li = el("li");
  if (onClick) {
    const b = el("button", null, text);
    b.type = "button";
    b.addEventListener("click", onClick);
    li.appendChild(b);
  } else { li.textContent = text; li.className = "current"; }
  return li;
}

function writeHash() {
  const parts = [];
  if (state.skill) parts.push("skill=" + state.skill);
  if (state.t) parts.push("t=" + state.t.from + "-" + state.t.to);
  const h = parts.length ? "#" + parts.join("&") : "";
  if (location.hash !== h) history.replaceState(null, "", location.pathname + location.search + h);
}

function render() {
  crumbs.replaceChildren();
  const skill = SKILLS.find((s) => s.id === state.skill);
  if (!skill) {
    show("system");
    crumbs.appendChild(crumb("The system"));
    levelEl.textContent = "level 1 of 3";
    zoomOut.hidden = true;
  } else if (!state.t) {
    renderSkill(views.skill, skill, (id, t) => { state = { skill: id, t }; render(); });
    show("skill");
    crumbs.appendChild(crumb("The system", () => { state = { skill: null, t: null }; render(); }));
    crumbs.appendChild(crumb(skill.title));
    levelEl.textContent = "level 2 of 3";
    zoomOut.hidden = false;
  } else {
    renderChange(views.change, skill, state.t);
    show("change");
    crumbs.appendChild(crumb("The system", () => { state = { skill: null, t: null }; render(); }));
    crumbs.appendChild(crumb(skill.title, () => { state = { skill: skill.id, t: null }; render(); }));
    crumbs.appendChild(crumb(state.t.title));
    levelEl.textContent = "level 3 of 3";
    zoomOut.hidden = false;
  }
  writeHash();
  window.scrollTo({ top: Math.min(window.scrollY, document.getElementById("stage").offsetTop - 24) });
}

function out() {
  if (state.t) state = { skill: state.skill, t: null };
  else if (state.skill) state = { skill: null, t: null };
  render();
}

function readHash() {
  const p = new URLSearchParams(location.hash.slice(1));
  const skill = SKILLS.find((s) => s.id === p.get("skill"));
  let t = null;
  if (skill && p.get("t")) {
    const [from, to] = p.get("t").split("-");
    t = skill.transitions.find((x) => x.from === from && x.to === to) || null;
  }
  state = { skill: skill ? skill.id : null, t };
}

zoomOut.addEventListener("click", out);
document.addEventListener("keydown", (e) => { if (e.key === "Escape") out(); });
window.addEventListener("hashchange", () => { readHash(); render(); });

await initSite();
renderMap(document.getElementById("map"), (id) => { state = { skill: id, t: null }; render(); });
renderOwners(document.getElementById("owners"), (id) => { state = { skill: id, t: null }; render(); });
renderProcess(document.getElementById("process"));
readHash();
render();
