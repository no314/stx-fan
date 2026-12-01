// evolution-2: one camera over a world built by zt_evolution2-layout.js. DOM calls only; the
// camera state lives in the URL hash so any view is linkable. Three bands of detail: the far
// band shows lanes and bundles, the middle band splits bundles into paths, the near band adds
// the rule text with fixed guides for orientation.
import { SKILLS, KINDS } from "./zt_evolution-data.js";
import { COLUMNS, LANES, COL_W, GAPS, SPAN_X0, SPAN_X1, WORLD_W, WORLD_H, TOP, FONT, colX, colIndex, layout, bandOf } from "./zt_evolution2-layout.js";

const SVG = "http://www.w3.org/2000/svg";
const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const fmt = (n) => n.toLocaleString("en-US");
const colLabel = (id) => COLUMNS[colIndex(id)].label;
const laneLabel = (id) => LANES.find((l) => l.id === id).label;

function svgEl(tag, attrs, text) {
  const e = document.createElementNS(SVG, tag);
  for (const [k, v] of Object.entries(attrs || {})) e.setAttribute(k, v);
  if (text !== undefined) e.textContent = text;
  return e;
}
function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}
// World-sized text in the gutter: lines as tspans, font size in world units.
function worldText(lines, x, y, size, cls, anchor) {
  const t = svgEl("text", { class: cls, x, y, "text-anchor": anchor || "start" });
  t.style.setProperty("--w", size);
  lines.forEach((s, i) => t.appendChild(svgEl("tspan", { x, dy: i ? size * 1.2 : size }, s)));
  return t;
}

const root = document.documentElement;
const stage = document.getElementById("stage");
const world = document.getElementById("world");
const scene = document.getElementById("scene");
const labelsLayer = document.getElementById("labels");
const guideTop = document.getElementById("guide-top");
const guideLeft = document.getElementById("guide-left");
const header = document.querySelector(".top");
const footer = document.querySelector(".bottom");
const bandEl = document.getElementById("band");
const scrub = document.getElementById("scrub");
const scrubCols = document.getElementById("scrub-cols");
const scrubMarks = document.getElementById("scrub-marks");
const scrubWin = document.getElementById("scrub-win");

const L = layout();
const bySkill = Object.fromEntries(SKILLS.map((s) => [s.id, s]));
const pathById = Object.fromEntries(L.paths.map((p) => [p.id, p]));
const pathEls = new Map();    // path id -> svg path
const labelEls = new Map();   // path id -> card
const bundleEls = new Map();  // bundle id -> { path, label, text }
const guideCols = new Map();  // column id -> div in the top guide
const guideLanes = new Map(); // lane id -> div in the left guide
const secTexts = [];          // section labels, hidden when their slice is thinner than the text
let rulesG, bundlesG, measured = [];

// ---------- UI scale ----------
function setUi() {
  const ui = Math.min(1.6, Math.max(1, window.innerWidth / 1400));
  root.style.setProperty("--ui", ui.toFixed(3));
  return ui;
}

// ---------- scene ----------
function renderScene() {
  scene.setAttribute("width", WORLD_W);
  scene.setAttribute("height", WORLD_H);
  scene.setAttribute("viewBox", `0 0 ${WORLD_W} ${WORLD_H}`);
  const defs = svgEl("defs");
  const m = svgEl("marker", { id: "arrow2", viewBox: "0 0 10 10", refX: "9", refY: "5", markerWidth: "6", markerHeight: "6", orient: "auto-start-reverse" });
  m.appendChild(svgEl("path", { d: "M0,0 L10,5 L0,10 z", fill: "#56616d" }));
  defs.appendChild(m);
  scene.appendChild(defs);

  // columns
  const cols = svgEl("g", { class: "columns" });
  COLUMNS.forEach((c, i) => {
    cols.appendChild(svgEl("rect", { class: "col-bg", x: colX(i) - 8, y: TOP - 8, width: COL_W + 16, height: L.bounds.y1 - TOP, rx: 8 }));
    const g = svgEl("g", { class: "col-head-g", role: "button", tabindex: "0", "aria-label": "Animate every rule that arrives in " + c.label });
    const t = svgEl("text", { class: "col-head", x: colX(i), y: TOP - 40 });
    t.appendChild(svgEl("tspan", { x: colX(i) }, c.label));
    t.appendChild(svgEl("tspan", { class: "col-when", x: colX(i), dy: "1.3em" }, c.when));
    g.appendChild(t);
    const go = () => animateColumn(c.id);
    g.addEventListener("click", go);
    g.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); } });
    cols.appendChild(g);
  });
  scene.appendChild(cols);

  // lanes: spines, bands between versions, rects and word counts
  const lanes = svgEl("g", { class: "lanes" });
  for (const sp of L.spines) if (sp.x2 > sp.x1) lanes.appendChild(svgEl("line", { class: "spine", x1: sp.x1, y1: sp.y, x2: sp.x2, y2: sp.y }));
  for (const lane of LANES) {
    const rects = L.rect[lane.id];
    if (lane.kind === "skill") {
      for (let i = 0; i < rects.length - 1; i++) {
        const a = rects[i], b = rects[i + 1];
        if (!a || !b) continue;
        const x1 = a.x + a.w, x2 = b.x, cx = (x1 + x2) / 2;
        const d = `M${x1},${a.y} C${cx},${a.y} ${cx},${b.y} ${x2},${b.y} L${x2},${b.y + b.h} C${cx},${b.y + b.h} ${cx},${a.y + a.h} ${x1},${a.y + a.h} Z`;
        lanes.appendChild(svgEl("path", { class: "lane-band skill", d }));
      }
    }
    rects.forEach((r, i) => {
      if (!r) return;
      lanes.appendChild(svgEl("rect", { class: "lane-rect " + lane.kind, x: r.x, y: r.y, width: r.w, height: r.h, rx: lane.kind === "skill" ? 3 : 1 }));
      if (lane.kind === "skill") {
        const v = bySkill[lane.id].versions.find((x) => x.id === COLUMNS[i].id);
        lanes.appendChild(svgEl("text", { class: "lane-words", x: r.x + r.w - 4, y: r.y + r.h + 4, "text-anchor": "end", "dominant-baseline": "hanging" }, fmt(v.words) + " words"));
      }
    });
  }
  scene.appendChild(lanes);

  // sections, visible from the middle band
  const secs = svgEl("g", { class: "sections" });
  for (const s of L.sections) {
    secs.appendChild(svgEl("rect", { class: "sec" + (s.candidate ? " candidate" : ""), x: s.x, y: s.y, width: s.w, height: s.h }));
    const a = svgEl("text", { class: "sec-label", x: s.x + 4, y: s.y + s.h / 2, "dominant-baseline": "middle" }, s.name);
    const b = svgEl("text", { class: "sec-words", x: s.x + s.w - 4, y: s.y + s.h / 2, "text-anchor": "end", "dominant-baseline": "middle" }, String(s.words));
    secTexts.push({ h: s.h, w: s.w, name: s.name, count: String(s.words).length, els: [a, b] });
    secs.append(a, b);
  }
  scene.appendChild(secs);

  // the process block: connectors first, then nodes and lane names over them
  const proc = svgEl("g", { class: "gutter" });
  for (const c of L.connectors) proc.appendChild(svgEl("path", { class: "conn " + c.kind, d: c.d }));
  const over = svgEl("g", { class: "gutter-text" });
  for (const n of Object.values(L.nodes)) {
    const g = svgEl("g", { class: "pnode", transform: `translate(${n.x},${n.y})` });
    g.appendChild(svgEl("rect", { width: n.w, height: n.h }));
    g.appendChild(worldText([n.label], n.w / 2, 8, FONT.node, "pt", "middle"));
    g.appendChild(worldText([n.sub], n.w / 2, 30, FONT.nodeSub, "psub", "middle"));
    over.appendChild(g);
  }
  for (const n of L.names) {
    const g = svgEl("g", { class: "lname" });
    const bg = svgEl("rect", { class: "name-bg" });
    g.appendChild(bg);
    const t = worldText(n.lines, n.x, n.y, FONT.lane, "lane-name", "end");
    const s = worldText([n.sub], n.x, n.y + n.lines.length * FONT.lane * 1.2, FONT.laneSub, "lane-sub", "end");
    g.append(t, s);
    over.appendChild(g);
    measured.push({ bg, els: [t, s] });
  }
  for (const c of L.connectors) {
    if (!c.label) continue;
    const g = svgEl("g", { class: "conn-label-g" });
    const bg = svgEl("rect", { class: "conn-bg" });
    const t = worldText(c.lines, c.lx, c.ly, FONT.phrase, "conn-label", c.anchor);
    g.append(bg, t);
    over.appendChild(g);
    measured.push({ bg, els: [t] });
  }
  proc.appendChild(over);
  scene.appendChild(proc);

  // bundles: one path per (skill, transition, kind, target lane), the only arrows at the far band
  bundlesG = svgEl("g", { class: "bundles" });
  for (const b of L.bundles) {
    const e = svgEl("path", { class: "bundle " + b.kind, d: b.d, "stroke-width": b.width, tabindex: "0", role: "button", "aria-label": `${b.count} ${b.kind}, ${bySkill[b.skill].title}, ${colLabel(b.from)} to ${colLabel(b.to)}` });
    const lg = svgEl("g", { class: "bundle-label" });
    const t = svgEl("text", { class: "bl-text " + b.kind, x: b.lx, y: b.ly, "text-anchor": "middle", "dominant-baseline": "middle" }, `${b.count} ${b.kind}`);
    lg.append(t);
    const on = () => lightBundle(b.id, true), off = () => lightBundle(b.id, false);
    for (const x of [e, lg]) { x.addEventListener("pointerenter", on); x.addEventListener("pointerleave", off); }
    e.addEventListener("focus", on);
    e.addEventListener("blur", off);
    const open = () => openBundle(b);
    e.addEventListener("click", open);
    lg.addEventListener("click", open);
    e.addEventListener("keydown", (ev) => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); open(); } });
    bundlesG.append(e, lg);
    bundleEls.set(b.id, { path: e, label: lg, text: t });
  }
  scene.appendChild(bundlesG);

  // rules: one path per change per target lane, with a card in the labels layer
  rulesG = svgEl("g", { class: "rules" });
  for (const p of L.paths) {
    const e = svgEl("path", { class: "rule " + p.kind, d: p.d, tabindex: "0", role: "img", "aria-label": KINDS[p.kind] + ", " + colLabel(p.from) + " to " + colLabel(p.to) + ": " + p.text });
    e.dataset.id = p.id;
    e.addEventListener("pointerenter", () => light(p.id, true));
    e.addEventListener("pointerleave", () => light(p.id, false));
    e.addEventListener("focus", () => light(p.id, true));
    e.addEventListener("blur", () => light(p.id, false));
    rulesG.appendChild(e);
    pathEls.set(p.id, e);

    const d = el("div", "rl " + p.kind);
    d.appendChild(el("span", "k", KINDS[p.kind] + ", " + colLabel(p.from) + " to " + colLabel(p.to)));
    d.appendChild(el("span", "t", p.text));
    const origin = p.kind === "moved" ? `from ${colLabel(p.from)}, ${laneLabel(p.skill)}, to ${laneLabel(p.lane)}` : `from ${colLabel(p.from)}, ${laneLabel(p.skill)}`;
    d.appendChild(el("span", "origin", origin));
    d.dataset.id = p.id;
    d.hidden = true;
    d.addEventListener("pointerenter", () => light(p.id, true));
    d.addEventListener("pointerleave", () => light(p.id, false));
    labelsLayer.appendChild(d);
    labelEls.set(p.id, d);
  }
  scene.appendChild(rulesG);
}

// Background boxes behind the gutter text, sized from the rendered glyphs.
function measureGutter() {
  for (const m of measured) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const e of m.els) { const b = e.getBBox(); x0 = Math.min(x0, b.x); y0 = Math.min(y0, b.y); x1 = Math.max(x1, b.x + b.width); y1 = Math.max(y1, b.y + b.height); }
    m.bg.setAttribute("x", x0 - 4); m.bg.setAttribute("y", y0 - 2);
    m.bg.setAttribute("width", x1 - x0 + 8); m.bg.setAttribute("height", y1 - y0 + 4);
  }
}

// ---------- guides: screen-space strips naming the columns and lanes in view ----------
function renderGuides() {
  for (const c of COLUMNS) { const d = el("div", "gl", c.label); guideTop.appendChild(d); guideCols.set(c.id, d); }
  for (const l of LANES) { const d = el("div", "gl", l.label); guideLeft.appendChild(d); guideLanes.set(l.id, d); }
}
function updateGuides() {
  const { w, h } = viewport();
  const topH = header.offsetHeight, botH = footer.offsetHeight;
  COLUMNS.forEach((c, i) => {
    const [x0] = toScreen(colX(i), 0), [x1] = toScreen(colX(i) + COL_W, 0);
    const d = guideCols.get(c.id);
    const show = x1 > 0 && x0 < w;
    d.hidden = !show;
    if (show) d.style.left = Math.max(8, Math.min(x0, w - 8)) + "px";
  });
  for (const l of LANES) {
    const [, y0] = toScreen(0, L.laneTop[l.id]), [, y1] = toScreen(0, L.laneTop[l.id] + l.slot), [, ym] = toScreen(0, L.laneMid[l.id]);
    const d = guideLanes.get(l.id);
    const show = y1 > topH && y0 < h - botH;
    d.hidden = !show;
    if (show) d.style.top = Math.max(topH + 8, Math.min(ym, h - botH - 8)) + "px";
  }
}

// ---------- highlight and particles ----------
function light(id, on) {
  const p = pathById[id];
  pathEls.get(id).classList.toggle("lit", on);
  labelEls.get(id).classList.toggle("lit", on);
  guideCols.get(p.from).classList.toggle("lit", on);
  guideLanes.get(p.skill).classList.toggle("lit", on);
  if (p.lane !== p.skill) guideLanes.get(p.lane).classList.toggle("lit", on);
  if (on) particle(pathEls.get(id));
}
function lightBundle(id, on) {
  const b = bundleEls.get(id);
  b.path.classList.toggle("lit", on);
  b.label.classList.toggle("lit", on);
}
function particle(pathEl, delay = 0) {
  if (reduced) return;
  const len = pathEl.getTotalLength();
  const dot = svgEl("circle", { class: "particle", r: 3 });
  const start = performance.now() + delay;
  const run = (now) => {
    const t = (now - start) / 600;
    if (t < 0) { requestAnimationFrame(run); return; }
    if (t >= 1) { dot.remove(); return; }
    const pt = pathEl.getPointAtLength(len * (1 - Math.pow(1 - t, 3)));
    dot.setAttribute("cx", pt.x);
    dot.setAttribute("cy", pt.y);
    if (!dot.isConnected) scene.appendChild(dot);
    requestAnimationFrame(run);
  };
  requestAnimationFrame(run);
}
function animateColumn(colId) {
  let k = 0;
  if (band === "far") { for (const b of L.bundles) if (b.to === colId) particle(bundleEls.get(b.id).path, k++ * 60); return; }
  for (const p of L.paths) if (p.to === colId) particle(pathEls.get(p.id), k++ * 30);
}

// ---------- camera ----------
const cam = { s: 1, tx: 0, ty: 0 };
const MIN_S = 0.3, MAX_S = 8;
let settleTimer = 0;

function viewport() { return { w: stage.clientWidth, h: stage.clientHeight }; }
function toScreen(x, y) { return [x * cam.s + cam.tx, y * cam.s + cam.ty]; }
// Fit the content bounds into the viewport between the header strip and the bottom strip.
function fit() {
  const { w, h } = viewport();
  const topH = header.offsetHeight, botH = footer.offsetHeight, pad = 12;
  const B = L.bounds, bw = B.x1 - B.x0, bh = B.y1 - B.y0;
  const aw = w - 2 * pad, ah = h - topH - botH - 2 * pad;
  cam.s = Math.min(aw / bw, ah / bh);
  cam.tx = pad + (aw - bw * cam.s) / 2 - B.x0 * cam.s;
  cam.ty = topH + pad + (ah - bh * cam.s) / 2 - B.y0 * cam.s;
  apply();
}
function zoomAt(px, py, k) {
  const s2 = Math.min(MAX_S, Math.max(MIN_S, cam.s * k));
  const kk = s2 / cam.s;
  cam.tx = px - (px - cam.tx) * kk;
  cam.ty = py - (py - cam.ty) * kk;
  cam.s = s2;
  apply();
}
function panBy(dx, dy) { cam.tx += dx; cam.ty += dy; apply(); }
function centerOn(wx, wy, s) {
  const { w, h } = viewport();
  if (s) cam.s = Math.min(MAX_S, Math.max(MIN_S, s));
  cam.tx = w / 2 - wx * cam.s;
  cam.ty = h / 2 - wy * cam.s;
  apply();
}
function moveTo(wx, wy, s) {
  if (reduced) { centerOn(wx, wy, s); return; }
  const { w, h } = viewport();
  const from = { ...cam }, to = { s, tx: w / 2 - wx * s, ty: h / 2 - wy * s };
  let t0 = 0;
  const step = (now) => {
    t0 ||= now;
    const t = Math.max(0, Math.min(1, (now - t0) / 280)), e = 1 - Math.pow(1 - t, 3);
    cam.s = from.s + (to.s - from.s) * e;
    cam.tx = from.tx + (to.tx - from.tx) * e;
    cam.ty = from.ty + (to.ty - from.ty) * e;
    apply(t < 1);
    if (t < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
// A bundle opens at the middle band, centered on its transition pair.
function openBundle(b) { moveTo(b.mx, b.my, 2); }

const BAND_TEXT = { far: "lanes and bundles", middle: "paths and sections", near: "the rule text beside every path" };
function apply(transient) {
  world.style.transform = `translate(${cam.tx}px,${cam.ty}px) scale(${cam.s})`;
  world.style.setProperty("--s", cam.s);
  setBand(bandOf(cam.s));
  if (band !== "far") fitSections();
  bandEl.textContent = `${band} zoom, ${cam.s.toFixed(2)}x: ${BAND_TEXT[band]}`;
  updateScrub();
  updateGuides();
  if (band === "near") placeLabels();
  clearTimeout(settleTimer);
  if (!transient) settleTimer = setTimeout(writeHash, 150);
}

// Section labels hide when their slice is under 13 screen px, and shorten when the band is too
// narrow for the name beside its word count.
function fitSections() {
  const ui = parseFloat(root.style.getPropertyValue("--ui")) || 1;
  const perChar = 11 * ui * 0.6;
  for (const t of secTexts) {
    const hide = t.h * cam.s < 13;
    for (const e of t.els) if (e.hidden !== hide) e.hidden = hide;
    if (hide) continue;
    const chars = Math.floor((t.w * cam.s - (t.count + 2) * perChar - 8) / perChar);
    const label = chars >= t.name.length ? t.name : chars > 4 ? t.name.slice(0, chars - 1) + "\u2026" : "";
    if (t.els[0].textContent !== label) t.els[0].textContent = label;
  }
}

// ---------- bands: bundles split into paths at 1.5x and merge again below it ----------
let band = null;
let running = [];
function stopRunning() { for (const a of running) a.cancel(); running = []; }
function setBand(next) {
  if (next === band) return;
  const prev = band;
  band = next;
  stage.dataset.band = next;
  if (prev === null) { showPaths(next !== "far"); return; }
  if (prev === "far" && next !== "far") splitBundles();
  else if (prev !== "far" && next === "far") mergeBundles();
}
function showPaths(on) {
  rulesG.style.visibility = on ? "visible" : "hidden";
  bundlesG.style.visibility = on ? "hidden" : "visible";
  for (const e of pathEls.values()) { e.style.opacity = ""; e.style.strokeDasharray = ""; e.style.strokeDashoffset = ""; }
  for (const b of bundleEls.values()) { b.path.style.opacity = ""; b.label.style.opacity = ""; }
}
// Every bundle fades over 250 ms while its paths draw in from the bundle's source, 400 ms each,
// 20 ms apart. Reworded paths are dashed, so they fade in on the same clock instead of drawing.
function splitBundles() {
  stopRunning();
  if (reduced) { showPaths(true); return; }
  rulesG.style.visibility = "visible";
  bundlesG.style.visibility = "visible";
  const ease = "cubic-bezier(.2,.7,.2,1)";
  for (const b of L.bundles) {
    const be = bundleEls.get(b.id);
    for (const x of [be.path, be.label]) running.push(x.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 250, fill: "forwards" }));
    b.paths.forEach((id, k) => {
      const e = pathEls.get(id);
      const len = e.getTotalLength();
      let a;
      if (pathById[id].kind === "reworded") {
        a = e.animate([{ opacity: 0 }, { opacity: 0.75 }], { duration: 400, delay: k * 20, fill: "forwards", easing: ease });
      } else {
        e.style.strokeDasharray = len;
        a = e.animate([{ strokeDashoffset: len }, { strokeDashoffset: 0 }], { duration: 400, delay: k * 20, fill: "forwards", easing: ease });
      }
      running.push(a);
    });
  }
  Promise.all(running.map((a) => a.finished)).then(() => { showPaths(true); running = []; }, () => {});
}
// The reverse: paths retract to their source while the bundles return.
function mergeBundles() {
  stopRunning();
  if (reduced) { showPaths(false); return; }
  rulesG.style.visibility = "visible";
  bundlesG.style.visibility = "visible";
  const ease = "cubic-bezier(.6,0,.8,.4)";
  for (const b of L.bundles) {
    const be = bundleEls.get(b.id);
    for (const x of [be.path, be.label]) running.push(x.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 250, delay: 150, fill: "forwards" }));
    b.paths.forEach((id, k) => {
      const e = pathEls.get(id);
      const len = e.getTotalLength();
      let a;
      if (pathById[id].kind === "reworded") {
        a = e.animate([{ opacity: 0.75 }, { opacity: 0 }], { duration: 400, delay: k * 20, fill: "forwards", easing: ease });
      } else {
        e.style.strokeDasharray = len;
        a = e.animate([{ strokeDashoffset: 0 }, { strokeDashoffset: len }], { duration: 400, delay: k * 20, fill: "forwards", easing: ease });
      }
      running.push(a);
    });
  }
  Promise.all(running.map((a) => a.finished)).then(() => { showPaths(false); running = []; }, () => {});
}

// Rule text at the near band: each card sits at its path's end, stacked so cards in one column
// and lane do not overlap.
function placeLabels() {
  const { w, h } = viewport();
  const ui = parseFloat(root.style.getPropertyValue("--ui")) || 1;
  const cardW = 300 * ui;
  const byCol = {};
  for (const p of L.paths) {
    const [sx, sy] = toScreen(p.x2, p.y2);
    const d = labelEls.get(p.id);
    if (sx < 0 || sx - cardW > w || sy < -80 || sy > h + 80) { d.hidden = true; continue; }
    d.hidden = false;
    (byCol[p.col + ":" + p.lane] ||= []).push({ d, sx, sy });
  }
  for (const list of Object.values(byCol)) {
    list.sort((a, b) => a.sy - b.sy);
    let floor = -Infinity;
    for (const it of list) {
      const y = Math.max(it.sy, floor);
      it.d.style.left = it.sx - cardW - 8 + "px";
      it.d.style.top = y - 10 + "px";
      floor = y + 72 * ui;
    }
  }
}

// ---------- hash ----------
function writeHash() {
  const { w, h } = viewport();
  const cx = (w / 2 - cam.tx) / cam.s, cy = (h / 2 - cam.ty) / cam.s;
  const hash = `#x=${cx.toFixed(0)}&y=${cy.toFixed(0)}&z=${cam.s.toFixed(2)}`;
  if (location.hash !== hash) history.replaceState(null, "", hash);
}
function readHash() {
  const q = new URLSearchParams(location.hash.slice(1));
  const x = parseFloat(q.get("x")), y = parseFloat(q.get("y")), z = parseFloat(q.get("z"));
  if ([x, y, z].some((n) => Number.isNaN(n))) return false;
  centerOn(x, y, z);
  return true;
}

// ---------- input ----------
stage.addEventListener("wheel", (e) => {
  e.preventDefault();
  if (e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) { panBy(-(e.deltaX || e.deltaY), 0); return; }
  const k = Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0018));
  zoomAt(e.clientX, e.clientY, k);
}, { passive: false });

let drag = null;
stage.addEventListener("pointerdown", (e) => {
  if (e.button !== 0) return;
  drag = { x: e.clientX, y: e.clientY, moved: false, id: e.pointerId };
});
stage.addEventListener("pointermove", (e) => {
  if (!drag) return;
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
  if (!drag.moved && Math.hypot(dx, dy) < 3) return;
  drag.moved = true;
  stage.setPointerCapture(drag.id);
  stage.classList.add("dragging");
  panBy(dx, dy);
  drag.x = e.clientX; drag.y = e.clientY;
});
const endDrag = () => { drag = null; stage.classList.remove("dragging"); };
stage.addEventListener("pointerup", endDrag);
stage.addEventListener("pointercancel", endDrag);

window.addEventListener("keydown", (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (/^(INPUT|TEXTAREA|SELECT|A)$/.test(e.target.tagName)) return;
  const { w, h } = viewport();
  const step = 80;
  if (e.key === "ArrowLeft") panBy(step, 0);
  else if (e.key === "ArrowRight") panBy(-step, 0);
  else if (e.key === "ArrowUp") panBy(0, step);
  else if (e.key === "ArrowDown") panBy(0, -step);
  else if (e.key === "+" || e.key === "=") zoomAt(w / 2, h / 2, 1.25);
  else if (e.key === "-") zoomAt(w / 2, h / 2, 0.8);
  else if (e.key === "0") fit();
  else return;
  e.preventDefault();
});

// ---------- scrubber: the five columns, bundle counts per gap, the visible window ----------
const SPAN = SPAN_X1 - SPAN_X0;
const cellEnd = (i) => (i + 1 < COLUMNS.length ? colX(i + 1) : SPAN_X1);
function renderScrub() {
  scrubCols.style.gridTemplateColumns = COLUMNS.map((c, i) => (cellEnd(i) - colX(i)) + "fr").join(" ");
  for (const c of COLUMNS) scrubCols.appendChild(el("span", null, c.label));
  L.transitions.forEach((t, i) => {
    const g = el("div", "mk");
    g.style.left = ((colX(i) + COL_W + GAPS[i] / 2 - SPAN_X0) / SPAN) * 100 + "%";
    g.title = `${colLabel(t.from)} to ${colLabel(t.to)}`;
    for (const kind of Object.keys(KINDS)) {
      if (!t.counts[kind]) continue;
      const c = el("span", "c " + kind);
      c.append(el("i", "sw " + kind), el("b", null, String(t.counts[kind])));
      c.title = `${t.counts[kind]} ${kind}`;
      g.appendChild(c);
    }
    scrubMarks.appendChild(g);
  });
  scrub.addEventListener("click", (e) => {
    if (e.target === scrubWin) return;
    const f = (e.clientX - scrub.getBoundingClientRect().left) / scrub.clientWidth;
    const wx = SPAN_X0 + f * SPAN;
    const wy = (viewport().h / 2 - cam.ty) / cam.s;
    moveTo(wx, wy, cam.s);
  });
  let sd = null;
  scrubWin.addEventListener("pointerdown", (e) => { sd = e.clientX; scrubWin.setPointerCapture(e.pointerId); e.stopPropagation(); });
  scrubWin.addEventListener("pointermove", (e) => {
    if (sd === null) return;
    const dxWorld = ((e.clientX - sd) / scrub.clientWidth) * SPAN;
    panBy(-dxWorld * cam.s, 0);
    sd = e.clientX;
  });
  scrubWin.addEventListener("pointerup", () => { sd = null; });
}
function updateScrub() {
  const { w } = viewport();
  const x0 = ((0 - cam.tx) / cam.s - SPAN_X0) / SPAN, x1 = ((w - cam.tx) / cam.s - SPAN_X0) / SPAN;
  const a = Math.max(0, Math.min(1, x0)), b = Math.max(0, Math.min(1, x1));
  scrubWin.style.left = a * 100 + "%";
  scrubWin.style.width = Math.max(1, (b - a) * 100) + "%";
}

// ---------- legend ----------
function renderLegend() {
  const legend = document.getElementById("legend");
  for (const [kind, label] of Object.entries(KINDS)) {
    const row = el("span", "row");
    row.append(el("i", "sw " + kind), el("span", null, label));
    legend.appendChild(row);
  }
}

// ---------- boot ----------
setUi();
renderScene();
renderGuides();
renderLegend();
renderScrub();
if (!readHash()) fit();
writeHash();
document.fonts.ready.then(() => { measureGutter(); });
window.addEventListener("resize", () => { setUi(); apply(); });
window.addEventListener("hashchange", () => { readHash(); });
