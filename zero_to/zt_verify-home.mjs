// Offline harness: serves the folder, intercepts the one chain read with a fixture, asserts
// every state of the homepage and the skills page, and records every request so nothing
// leaves localhost except the intercepted read.
import { chromium } from "playwright-core";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { serve, ROOT, LAUNCH, POX } from "./zt_serve.mjs";
import { SKILLS } from "./zt_skills-data.js";

const PORT = 4173, BASE = `http://127.0.0.1:${PORT}/`, FRONT = "http://127.0.0.1:4175/";
let pass = 0, fail = 0;
const check = (name, ok, detail = "") => { if (ok) pass++; else { fail++; console.log("FAIL", name, detail); } };

const server = await serve(PORT, ROOT);
const frontServer = await serve(4175, join(ROOT, ".."));
const browser = await chromium.launch(LAUNCH);
const page = await browser.newPage({ viewport: { width: 1200, height: 900 } });

const fixture = { pox: { ...POX, next_cycle: { ...POX.next_cycle } }, down: false };
let poxReads = 0;
const external = [];
const consoleErrors = [];
page.on("console", (m) => { if (m.type() === "error") consoleErrors.push(m.text()); });
page.on("request", (r) => { const u = new URL(r.url()); if (u.hostname !== "127.0.0.1") external.push(r.url()); });
await page.route("https://api.hiro.so/v2/pox", (route) => {
  poxReads++;
  if (fixture.down) return route.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: "{}" });
  route.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(fixture.pox) });
});
const site = JSON.parse(await (await fetch(BASE + "zt_site.json")).text());
const setCur = (cur) => { fixture.pox.current_burnchain_block_height = cur; };
const END = POX.next_cycle.reward_phase_start_block_height, START = END - POX.reward_cycle_length;
const label = () => page.textContent(".cb-label");

// ---- homepage, mid-cycle
await page.goto(BASE);
await page.waitForSelector(".cb-track");
check("title", (await page.title()) === "stx.fan · Zero to Home");
// Entries marked front appear only on the stx.fan front page, never on the zero_to pages.
const quickWords = site.quick.filter((q) => !q.sep && !q.front);
check("quick links rendered", (await page.$$eval(".quick .item > a", (a) => a.length)) === quickWords.length);
check("quick link hrefs", (await page.$$eval(".quick .item > a", (a) => a.map((x) => x.href))).join() === quickWords.map((q) => q.url).join());
check("one caret per entry with alternatives", (await page.$$(".quick .chev")).length === quickWords.filter((q) => q.more).length);
check("separators rendered", (await page.$$(".quick .sep")).length === site.quick.filter((q) => q.sep && !q.front).length);

// caret menu: opens with exactly the alternatives, Escape closes, click-away closes
await page.click(".quick .chev");
const explorer = quickWords.find((q) => q.label === "Explorer");
check("menu lists the alternatives", (await page.$$eval(".quick .menu a", (a) => a.map((x) => x.textContent + "|" + x.href))).join() === explorer.more.map((x) => x.label + "|" + x.url).join());
await page.keyboard.press("Escape");
check("Escape closes the menu", (await page.$(".quick .menu")) === null);
await page.click(".quick .chev");
await page.click(".searches .hint");
check("click-away closes the menu", (await page.$(".quick .menu")) === null);
check("the word itself is a plain link, not a menu trigger", (await page.$$eval(".quick .item > a", (a) => a.every((x) => x.target === "_blank"))));

// search boxes
check("search placeholders and hosts", (await page.$$eval(".searches input", (i) => i.map((x) => x.placeholder + "|" + x.nextElementSibling.textContent))).join() === site.search.map((s) => s.placeholder + "|" + s.host).join());
await page.evaluate(() => { window.__opened = []; window.open = (u) => window.__opened.push(u); });
for (const s of site.search) {
  await page.fill("#" + s.id, "post conditions");
  await page.press("#" + s.id, "Enter");
}
check("Enter opens each docs search", (await page.evaluate(() => window.__opened)).join() === site.search.map((s) => s.go + "post%20conditions").join());
await page.fill("#q-stacks", "   ");
await page.press("#q-stacks", "Enter");
check("empty search opens nothing", (await page.evaluate(() => window.__opened.length)) === site.search.length);

// tiles
// The expected order comes from the page's own orderApps, called on the already loaded module.
const ordered = await page.evaluate(async (apps) => (await import("./zt_home.js")).orderApps(apps), site.apps);
const firstDemo = ordered.findIndex((a) => a.demo);
check("one tile per app", (await page.$$(".tile")).length === site.apps.length);
check("tile names", (await page.$$eval(".tile h2", (h) => h.map((x) => x.textContent))).join() === ordered.map((a) => a.name).join());
check("tile hrefs are relative mainnet app links", (await page.$$eval(".tile", (t) => t.map((x) => x.getAttribute("href")))).join() === ordered.map((a) => a.url).join());
check("each demo tile has one Demo pill, no other tile has one", (await page.$$eval(".tile", (t) => t.map((x) => [...x.querySelectorAll(".demo")].map((p) => p.textContent).join("|")))).join() === ordered.map((a) => (a.demo ? "Demo" : "")).join());
check("no demo tile before a tile that is not a demo", firstDemo === -1 || ordered.slice(firstDemo).every((a) => a.demo));
check("demos in reverse array order", ordered.filter((a) => a.demo).map((a) => a.url).join() === site.apps.filter((a) => a.demo).reverse().map((a) => a.url).join());
check("each tile is one link", (await page.$$(".tile a")).length === 0);
for (const a of site.apps) check("app folder exists: " + a.url, existsSync(join(ROOT, a.url, "index.html")));
check("footer skill links", (await page.$$eval(".site-foot .built a", (t) => t.map((x) => x.getAttribute("href") + "|" + x.textContent))).join() === site.skills.map((s) => s.url + "|" + s.label).join());
check("design skill is named only as such on the homepage", !(await page.evaluate(() => document.body.innerText)).includes("stacks-labs-dapp-design"));
// Each footer link names a page in this folder and, after a #, a card id on the skills page.
for (const s of site.skills) {
  const [file, id] = s.url.split("#");
  check("footer link target exists: " + s.url, existsSync(join(ROOT, file)) && (id === undefined || SKILLS.some((k) => k.id === id)));
}
check("evolution link opens evolution.html", site.skills.some((s) => s.label === "evolution" && s.url === "evolution.html"));
check("review date", (await page.textContent("#reviewed")) === "last reviewed " + site.reviewed);

// cycle bar, mid-cycle (39.76 percent)
check("cycle label mid", (await label()) === "Mainnet cycle #144, 39% done");
check("marker text mid", (await page.textContent(".cb-marker")) === "(1265 blocks to go) 969285");
check("ends row", (await page.textContent(".cb-ends")) === "Start bitcoin block 968450prepare 970450end 970549");
const geom = await page.evaluate(() => {
  const w = (s) => document.querySelector(s).getBoundingClientRect();
  const track = w(".cb-track"), fill = w(".cb-fill"), caret = w(".cb-caret"), prep = w(".cb-prep");
  return { fill: fill.width / track.width * 100, caret: (caret.left + caret.width / 2 - track.left) / track.width * 100, prep: (prep.left - track.left) / track.width * 100 };
});
check("fill width is the exact percentage", Math.abs(geom.fill - 39.76) < 0.3, String(geom.fill));
check("caret sits at the exact percentage", Math.abs(geom.caret - 39.76) < 0.5, String(geom.caret));
check("prepare zone starts at 95.24 percent", Math.abs(geom.prep - 95.24) < 0.3, String(geom.prep));
check("marker not pinned mid-cycle", (await page.$(".cb-marker.pin-left, .cb-marker.pin-right")) === null);

// boundary states
const states = [
  [END - 101, "Mainnet cycle #144, 95% done", "pin-right", false],
  [END - 100, "Mainnet cycle #144, 95% done (prepare phase)", "pin-right", true],
  [END - 50, "Mainnet cycle #144, 97% done (prepare phase)", "pin-right", true],
  [END - 3, "Mainnet cycle #144, 99% done (prepare phase)", "pin-right", true],
  [END - 1, "Mainnet cycle #144, 100% done (prepare phase)", "pin-right", true],
  [START, "Mainnet cycle #144, 0% done", "pin-left", false],
];
for (const [cur, expect, pin] of states) {
  setCur(cur);
  await page.reload();
  await page.waitForSelector(".cb-track");
  check("label at " + (END - cur) + " from end", (await label()) === expect, await label());
  check("marker pinned " + pin + " at " + (END - cur) + " from end", (await page.$(".cb-marker." + pin)) !== null);
  check("leader line present when pinned", (await page.$(".cb-marker .cb-lead")) !== null);
}
setCur(END - 1);
await page.reload();
await page.waitForSelector(".cb-track");
check("one block to go reads singular", (await page.textContent(".cb-marker")).startsWith("(1 block to go)"));
const caretEnd = await page.evaluate(() => { const t = document.querySelector(".cb-track").getBoundingClientRect(); const c = document.querySelector(".cb-caret").getBoundingClientRect(); return (c.left + c.width / 2 - t.left) / t.width * 100; });
check("caret at the true position one block from the end", caretEnd > 99.5, String(caretEnd));

// failed read renders as unavailable, never zero
setCur(POX.current_burnchain_block_height);
fixture.down = true;
await page.reload();
await page.waitForSelector(".cb-track");
check("failed read renders unavailable", (await label()).includes("unavailable"));
check("no fill on a failed read", (await page.$(".cb-fill")) === null);
check("no zero on a failed read", !(await label()).includes("0%"));
fixture.down = false;

// re-read every 60 seconds while visible
poxReads = 0;
await page.clock.install();
await page.reload();
await page.waitForSelector(".cb-fill");
await page.clock.runFor(60_500);
await page.waitForTimeout(300);
check("re-reads after a minute", poxReads >= 2, String(poxReads));
await page.clock.runFor(60_000);
await page.waitForTimeout(300);
check("keeps re-reading every minute", poxReads >= 3, String(poxReads));

// house rules
check("nothing in localStorage", (await page.evaluate(() => localStorage.length)) === 0);
check("no em dash on the homepage", !(await page.evaluate(() => document.body.innerText)).includes("—"));
check("no console errors on the homepage", consoleErrors.length === 0, consoleErrors.join(" | "));
check("no external requests except the intercepted pox read", external.every((u) => u === "https://api.hiro.so/v2/pox"), external.filter((u) => u !== "https://api.hiro.so/v2/pox").join(" "));

// ---- skills page
await page.goto(BASE + "skills.html#stacks-dapp-architecture");
await page.waitForSelector(".skill-card .mdblock");
await page.waitForFunction(() => [...document.querySelectorAll(".mdblock")].every((b) => b.textContent.length > 100));
check("skills title", (await page.title()).endsWith("Skills"));
check("anchor scrolled the target card into view", (await page.evaluate(() => document.getElementById("stacks-dapp-architecture").getBoundingClientRect().top)) < 120);

check("one card per entry", (await page.$$(".skill-card")).length === SKILLS.length);
check("card ids match the footer anchors", (await page.$$eval(".skill-card", (c) => c.map((x) => x.id))).join() === SKILLS.map((s) => s.id).join());
check("newest version active by default", (await page.$$eval(".skill-card .tab.active", (t) => t.map((x) => x.textContent))).join() === SKILLS.map((s) => s.versions[0].label).join());
// GitHub Pages runs Jekyll unless .nojekyll exists at the repo root, and Jekyll turns any
// markdown file with YAML front matter into an HTML page and stops serving the .md. The skill
// texts all start with front matter, so the site must opt out (found live 2026-10-03).
check(".nojekyll at the repo root", existsSync(join(ROOT, "..", ".nojekyll")));
for (const s of SKILLS) for (const v of s.versions) {
  const r = await fetch(BASE + v.file);
  check("version file served: " + v.file, r.ok && (await r.text()).length > 500);
}
for (const s of SKILLS) for (const v of s.versions) for (const f of [...(v.refs ?? []), ...(v.assets ?? [])]) {
  check("file named in zt_skills-data.js exists: " + f.file, existsSync(join(ROOT, f.file)));
}
// The v3 and v4 skills name their hosted reference files and stylesheets, a reference as
// zt_skill-ref-<skill>-<name>.zero_to-vN.md, mostly followed by "(names a, b, c)". Where the
// list is missing (the v4 design skill), the names are the version's refs in zt_skills-data.js.
// Each must exist here.
for (const ver of ["v3", "v4"]) for (const id of ["static-first-architecture", "stacks-dapp-architecture", "stacks-labs-dapp-design"]) {
  const text = readFileSync(join(ROOT, "zt_skill-" + id + ".zero_to-" + ver + ".md"), "utf8");
  const refs = SKILLS.find((s) => s.id === id).versions.find((v) => v.label === "zero_to " + ver).refs;
  const listed = refs.map((r) => r.label.replace("references/", "").replace(".md", ""));
  const named = [];
  const re = new RegExp("(zt_skill-(?:ref|asset)-[a-z-]+?)(<name>)?(\\.zero_to-" + ver + "\\.(?:md|css))(?:` \\(names ([a-z, ]+)\\))?", "g");
  for (const m of text.matchAll(re)) {
    for (const n of m[2] ? (m[4] ? m[4].split(", ") : listed) : [""]) named.push(m[1] + n + m[3]);
  }
  check(ver + " skill text names its hosted files: " + id, named.length > 0);
  for (const f of named) check("hosted file named in " + id + " " + ver + " exists: " + f, existsSync(join(ROOT, f)));
}
for (const s of SKILLS) {
  const v = s.versions[0], files = [...(v.refs ?? []), ...(v.assets ?? [])];
  check("newest version links its files: " + s.id, (await page.$$eval("#" + s.id + " .reffiles a", (a) => a.map((x) => x.getAttribute("href")))).join() === files.map((f) => f.file).join());
}
const card = SKILLS[0];
const before = await page.textContent("#" + card.id + " .revtag");
await page.click(`#${card.id} .tab:nth-child(${card.versions.length})`);
await page.waitForFunction((id) => document.querySelector("#" + id + " .tab.active").textContent === "Original", card.id);
await page.waitForFunction((id) => document.querySelector("#" + id + " .mdblock").textContent.length > 100, card.id);
check("tab changes the revision note", (await page.textContent("#" + card.id + " .revtag")) !== before);
check("version without reference files shows no file links", (await page.$$("#" + card.id + " .reffiles a")).length === 0);
check("tab loads that version verbatim", (await page.textContent("#" + card.id + " .mdblock")).includes("name: static-first-architecture"));
// A hash-only goto is a same-document navigation, so reload to get a fresh load of the anchor.
await page.goto(BASE + "skills.html#static-first-architecture");
await page.reload();
await page.waitForFunction(() => document.querySelector("#static-first-architecture .mdblock")?.textContent.length > 100);
check("anchor #static-first-architecture shows zero_to v4 first", (await page.textContent("#static-first-architecture .tab.active")) === "zero_to v4");
check("anchor #static-first-architecture loads the v4 text", (await page.textContent("#static-first-architecture .mdblock")).includes("zero_to v4, merged 2026-11-21"));
check("no em dash outside the quoted documents", !(await page.evaluate(() => { const c = document.body.cloneNode(true); c.querySelectorAll(".mdblock").forEach((b) => b.remove()); return c.innerText; })).includes("—"));
check("no console errors on the skills page", consoleErrors.length === 0, consoleErrors.join(" | "));
check("skills page nothing in localStorage", (await page.evaluate(() => localStorage.length)) === 0);
check("still no external requests", external.every((u) => u === "https://api.hiro.so/v2/pox"));

// ---- stx.fan front page: the same quick links plus the front entries, section links one row lower
await page.goto(FRONT);
await page.waitForSelector("#quick .item");
const frontWords = site.quick.filter((q) => !q.sep);
check("front page quick links include the front entries", (await page.$$eval("#quick .item > a", (a) => a.map((x) => x.textContent + "|" + x.getAttribute("href")))).join() === frontWords.map((q) => q.label + "|" + q.url).join());
check("front page separators", (await page.$$("#quick .sep")).length === site.quick.filter((q) => q.sep).length);
check("front page has one wordmark", (await page.$$eval(".wordmark", (w) => w.map((x) => x.textContent))).join() === "stx.fan");
check("section links sit in the page nav", (await page.$$eval(".page-nav a", (a) => a.map((x) => x.getAttribute("href")))).join() === "#start,#tools,#staking,#links,history/,#about");
await page.click("#quick .chev");
check("front page caret menu opens", (await page.$$eval("#quick .menu a", (a) => a.length)) === explorer.more.length);
await page.keyboard.press("Escape");
await page.click("#quick .item > a[href='zero_to/']");
await page.waitForSelector(".tile");
check("Dapps opens Zero to Home", page.url() === FRONT + "zero_to/");
check("no console errors on the front page", consoleErrors.length === 0, consoleErrors.join(" | "));
check("front page makes no external requests", external.every((u) => u === "https://api.hiro.so/v2/pox"));

await browser.close();
server.close();
frontServer.close();
console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
