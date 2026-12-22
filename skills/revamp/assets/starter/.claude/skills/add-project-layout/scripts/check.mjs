/**
 * Checks every traced layout before anyone sees it.
 *   node .claude/skills/add-project-layout/scripts/check.mjs [slug]
 * Errors exit 1. Warnings need a look at the plan, and may be right as they are.
 */
import { readFileSync } from "node:fs";
import ts from "typescript";

const read = (p) => readFileSync(new URL(`../../../../${p}`, import.meta.url), "utf8");
// plan.ts only imports types and story.ts only imports plan.ts, so both run by themselves once types are stripped.
const run = (p) => ts.transpileModule(read(p), { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText;
const url = (js) => `data:text/javascript,${encodeURIComponent(js)}`;
const planUrl = url(run("src/world/plan.ts"));
const { area, centroid, grounds, inside, onRoad, places, seat, segments } = await import(planUrl);
const { blocked, ease, walkFor } = await import(url(run("src/world/story.ts").replace('"./plan"', JSON.stringify(planUrl))));

const layouts = JSON.parse(read("src/data/layouts.json"));
const records = JSON.parse(read("src/data/plots.json"));
const projects = read("src/data/projects.ts");
const only = process.argv[2];
if (only && !layouts[only]) {
  console.error(`No layout called ${only} in src/data/layouts.json`);
  process.exit(1);
}

/** Where the camera is at t, for the moments it is low enough to hit something. */
function* low(script) {
  const ts = script.shots.map((s) => s.t);
  for (let t = 1; t <= 5.85; t += 0.02) {
    const [x, y, z] = [0, 1, 2].map((i) => ease(ts, script.shots.map((s) => s.pos[i]), t));
    if (y < 27) yield { t, x, y, z };
  }
}

let errors = 0;
for (const [slug, l] of Object.entries(layouts)) {
  if (only && slug !== only) continue;
  const bad = [], warn = [];
  if (l.slug !== slug) bad.push(`slug inside the layout is ${l.slug}`);
  const at = projects.indexOf(`slug: "${slug}"`);
  if (at < 0) bad.push("no such project in projects.ts");
  const closed = !/status: "(.*?)"/.exec(projects.slice(at))?.[1].startsWith("Open");
  if (!new RegExp(`mapped(?:: string\\[\\])? = \\[.*"${slug}"`).test(projects)) bad.push("not in `mapped` in projects.ts, so its page won't show the layout");
  if (!["North", "East", "South", "West"].includes(l.up)) bad.push(`up is ${l.up}`);
  const place = places[slug];
  if (!place) bad.push("no gate in places, src/world/plan.ts");
  else if (!onRoad([place.start.x, place.start.z], l)) bad.push("the walk does not start on a road");

  const rec = new Map((records[slug] ?? []).map((r) => [r.n, r]));
  if (!rec.size) bad.push("no records in plots.json");
  const seen = new Set();
  for (const p of l.plots) {
    if (seen.has(p.n)) bad.push(`${p.n} appears twice`);
    seen.add(p.n);
    const r = rec.get(p.n);
    if (!r) bad.push(`${p.n} is not in plots.json`);
    else for (const k of ["size", "facing", "status"]) if (r[k] !== p[k]) bad.push(`${p.n} ${k} is ${p[k]} here and ${r[k]} in plots.json`);
    if (p.seen && p.status !== "ask") bad.push(`${p.n} has a status and a colour off the brochure. Keep one`);
    if (!["available", "booked", "sold", "ask"].includes(p.status)) bad.push(`${p.n} status is ${p.status}`);
    const off = (area(p.poly) - p.size) / p.size;
    if (Math.abs(off) > 0.14) warn.push(`${p.n} traced ${Math.round(area(p.poly))} sq ft, recorded ${p.size}`);
    const c = centroid(p.poly);
    const over = l.plots.find((q) => q !== p && inside(c, q.poly));
    if (over) bad.push(`${p.n} sits on ${over.n}`);
    if (l.roads.some((x) => inside(c, x))) bad.push(`${p.n} sits on a road`);
    if (place) {
      const s = seat(p, l.up);
      if (!onRoad([s.x + Math.sin(s.rot) * 8, s.z + Math.cos(s.rot) * 8], l)) warn.push(`${p.n} faces ${p.facing}, but there is no road in front of it`);
    }
  }
  for (const n of rec.keys()) if (!seen.has(n)) bad.push(`${n} is in plots.json but not traced`);

  if (place) {
    const script = walkFor(l, closed);
    const plot = l.plots.find((p) => p.n === script.plot);
    if (!plot) bad.push(`the walk goes to ${script.plot}, which isn't in the layout`);
    const hits = blocked(l, script.shots, script.plot, closed);
    for (const [n, t] of hits) bad.push(`the walk goes through the house on ${n} at t ${t.toFixed(2)}`);
    const off = [...low(script)].find(({ t, x, z }) => t > 1.9 && t < 2.95 && !onRoad([x, z], l) && !grounds(l).some((g) => inside([x, z], g)));
    if (off) bad.push(`the walk leaves the layout at t ${off.t.toFixed(2)}`);
    console.log(`  walk to ${script.plot}, ${plot?.size} sq ft, facing ${plot?.facing}`);
  }

  const count = (s) => l.plots.filter((p) => p.status === s).length;
  console.log(`${slug}: ${l.plots.length} plots, ${count("available")} open, ${count("booked")} booked, ${count("sold")} sold${count("ask") ? `, ${count("ask")} to ask about` : ""}`);
  bad.forEach((m) => console.log(`  error    ${m}`));
  warn.forEach((m) => console.log(`  warning  ${m}`));
  errors += bad.length;
}
console.log(errors ? `${errors} errors` : "No errors");
process.exit(errors ? 1 : 0);
