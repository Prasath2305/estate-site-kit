/**
 * Checks what a compiler can't: demo content left behind, facts with no source, missing files, lost
 * addresses from the old site, and a design that is still the starter's.
 *   node scripts/check-site.mjs
 * Errors exit 1. Warnings need a look, and may be right as they are.
 */
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { load, root } from "./load.mjs";

const bad = [], warn = [];
const read = (f) => (existsSync(join(root, f)) ? readFileSync(join(root, f), "utf8") : "");
const files = (d) => (existsSync(d) ? readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(join(d, e.name)) : [join(d, e.name)])) : []);
const src = files(join(root, "src")).filter((f) => /\.(tsx?|json|css)$/.test(f)).map((f) => ({ f: relative(root, f).replace(/\\/g, "/"), s: readFileSync(f, "utf8") }));

const { site, about, awards, people, reviews, story, faqs } = await load("src/data/site.ts");
const { projects, mapped, plotRecords, stops } = await load("src/data/projects.ts");
const { brand } = await load("src/data/brand.ts");
const { mark } = await load("src/data/logo.ts");
const { journal } = await load("src/data/journal.ts");
const layouts = JSON.parse(read("src/data/layouts.json") || "{}");
const redirects = JSON.parse(read("src/data/redirects.json") || "[]");

/* Demo content */
for (const { f, s } of src.filter((x) => x.f.startsWith("src/data/") || x.f === "src/world/plan.ts" || x.f === "src/world/story.ts")) {
  const hits = [...new Set(s.match(/\bSample [A-Z]\w+|\bsample-\w+|Demo (?:content|text|feature)|\/img\/demo\/[\w.]+|example\.com|0{5} 0{5}/g) ?? [])];
  if (hits.length) bad.push(`${f} still has demo content: ${hits.slice(0, 4).join(", ")}`);
}

/* Design still the starter's */
const css = read("src/app/globals.css"), layout = read("src/app/layout.tsx");
const token = (n) => new RegExp(`--color-${n}:\\s*(#[0-9a-f]{3,8})`, "i").exec(css)?.[1]?.toLowerCase();
for (const k of ["ink", "night"]) if (token(k) !== brand[k].toLowerCase()) bad.push(`--color-${k} is ${token(k)} in globals.css and ${brand[k]} in brand.ts. The 3D signs would not match the page`);
if (token("ink") === "#191c45" && token("brass") === "#b3925a") bad.push("the colours are the starter's. Choose this client's own (see DESIGN.md)");
if (/Marcellus/.test(layout) && /Hanken/.test(layout)) bad.push("the typefaces are the starter's. Choose this client's own (see DESIGN.md)");
if (!read("DESIGN.md") || /\bTODO\b/.test(read("DESIGN.md"))) bad.push("DESIGN.md is missing or unfinished");
const old = JSON.parse(read("scripts/starter-stills.json") || "{}");
for (const [f, sum] of Object.entries(old)) if (existsSync(join(root, f)) && createHash("sha1").update(readFileSync(join(root, f))).digest("hex") === sum) bad.push(`${f} is the starter's picture. Run: node scripts/stills.mjs home`);
if (!mark.paths.length && !mark.image) warn.push("no logo in src/data/logo.json, so the name is set in type");

/* Files the site points to */
for (const { f, s } of src)
  for (const [, p] of s.matchAll(/["'`(](\/(?:img|video|brochures|models|textures|docs)\/[^"'`)$?#{}\\]+\.\w+)/g))
    if (!existsSync(join(root, "public", decodeURIComponent(p)))) bad.push(`${f} points to ${p}, which isn't in public/`);
for (const f of files(join(root, "public")).filter((f) => /\.(jpe?g|png|webp)$/i.test(f))) if (statSync(f).size > 900e3) warn.push(`${relative(root, f)} is ${(statSync(f).size / 1e6).toFixed(1)} MB. Resize it to 2000 px or less`);

/* Projects */
const slugs = projects.map((p) => p.slug);
for (const s of new Set(slugs.filter((s, i) => slugs.indexOf(s) !== i))) bad.push(`two projects have the slug ${s}`);
for (const p of projects) {
  if (!p.images.length) bad.push(`${p.slug} has no picture`);
  if (!stops.includes(p.stop)) bad.push(`${p.slug} is at ${p.stop}, which isn't in stops`);
  if (p.rate !== undefined && !(p.rate > 50 && p.rate < 200000)) warn.push(`${p.slug} rate is ${p.rate} rupees a square foot`);
  if (p.from !== undefined && !(p.from > 2e5)) warn.push(`${p.slug} starts from ${p.from} rupees`);
}
for (const s of mapped) if (!layouts[s]) bad.push(`${s} is in mapped, but has no layout`);
for (const s of Object.keys(plotRecords)) if (!slugs.includes(s)) bad.push(`plots.json has ${s}, which isn't a project`);
// Placeholder lists on old sites are copied from project to project. Real land never repeats like that.
const lists = Object.entries(plotRecords).map(([s, l]) => [s, JSON.stringify(l.map((x) => [x.n, x.size, x.facing]))]);
lists.forEach(([a, x], i) => lists.slice(i + 1).forEach(([b, y]) => x === y && bad.push(`${a} and ${b} have exactly the same plots. One of them is a placeholder, and probably both`)));

/* Facts need a source */
const facts = read("research/facts.md"), flat = facts.replace(/[\s,]/g, "").toLowerCase();
const has = (v) => flat.includes(String(v).replace(/[\s,]/g, "").toLowerCase());
if (!facts) bad.push("research/facts.md is missing, so nothing on the site has a source");
else {
  const need = (what, v) => v && !has(v) && bad.push(`${what} (${v}) is not in research/facts.md`);
  need("the phone number", site.phone);
  need("the email address", site.email);
  need("the founding year", site.founded);
  for (const [, u] of site.social) need("a social link", u);
  for (const p of projects) {
    need(`${p.slug}'s name`, p.name);
    need(`${p.slug}'s rate`, p.rate);
    need(`${p.slug}'s starting price`, p.from);
    for (const n of p.approval?.match(/[A-Z0-9][A-Z0-9/.-]*\d[A-Z0-9/.-]*/gi) ?? []) need(`${p.slug}'s approval`, n);
    for (const [n, d] of p.nearby ?? []) if (!has(n) || !has(d)) bad.push(`${p.slug}: "${n}, ${d}" is not in research/facts.md`);
  }
  for (const r of reviews) need("a review by", r.name);
  for (const x of people) need("a person", x.name);
  for (const a of awards) need("an award", a.title);
  for (const [y, t] of about.years) if (!has(y)) bad.push(`"${y}, ${t}" is not in research/facts.md`);
}
if (site.visit.cab && !/cab|pick[- ]?up/i.test(facts)) bad.push("the form offers a free cab, but research/facts.md has no source for one");

/* Addresses from the old site */
const known = new Set(["/", "/projects", "/about", "/contact", "/compare", ...(journal.length ? ["/journal"] : []), ...slugs.map((s) => `/projects/${s}`), ...journal.map((j) => `/journal/${j.slug}`)]);
const rules = redirects.map(([from]) => new RegExp(`^${from.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\/:\w+\\?\*?/g, "/.+")}$`));
for (const [from, to] of redirects) {
  const path = to.split("#")[0].split("?")[0] || "/";
  if (!path.includes(":") && path.startsWith("/") && !known.has(path)) bad.push(`${from} redirects to ${to}, which doesn't exist`);
  if (known.has(from)) bad.push(`${from} is a page here and also redirects`);
}
const pages = JSON.parse(read("research/pages.json") || "[]");
if (!pages.length) warn.push("no research/pages.json, so old addresses were not checked");
const lost = pages.filter((p) => p.status === 200).map((p) => decodeURI(new URL(p.url).pathname).replace(/(.)\/$/, "$1")).filter((p) => !known.has(p) && !rules.some((r) => r.test(p)));
if (lost.length) bad.push(`${lost.length} addresses from the old site lead nowhere: ${[...new Set(lost)].slice(0, 8).join(", ")}. Add them to src/data/redirects.json`);

/* Words */
const copy = src.filter((x) => /src\/data\/(site|projects|walks)\.ts|words\.ts/.test(x.f)).map((x) => x.s).join("\n");
const puff = [...new Set(copy.match(/\b(dream homes?|world[- ]class|nestled|unparalleled|luxur(?:y|ious)|prestigious|state[- ]of[- ]the[- ]art|elevate|seamless|curated|one[- ]stop)\b/gi) ?? [])];
if (puff.length) warn.push(`sales words in the copy: ${puff.join(", ")}. Say what the thing is`);
if (src.some((x) => x.f.endsWith(".tsx") && /className="[^"]*\buppercase\b/.test(x.s))) warn.push("uppercase text in a component");
if (!faqs.length) warn.push("no FAQs");
if (site.status === "live" && /vercel\.app|localhost/.test(site.url)) bad.push("site.status is live, but site.url isn't the client's domain");
if (story && !existsSync(join(root, "public", story.video))) bad.push(`${story.video} is missing`);

bad.forEach((m) => console.log(`  error    ${m}`));
warn.forEach((m) => console.log(`  warning  ${m}`));
console.log(bad.length ? `${bad.length} errors` : `No errors. ${projects.length} projects, ${mapped.length} in 3D. Status: ${site.status}`);
process.exit(bad.length ? 1 : 0);
