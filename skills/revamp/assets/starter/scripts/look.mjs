/**
 * Photographs the running site on a desktop and a phone, and reports what a picture can't show:
 * pages that fail, script errors, broken pictures and sideways scrolling.
 *   node scripts/look.mjs <folder> [route ...]              such as: home projects about. None means the main ones
 *   node scripts/look.mjs <folder> home --t 0,1.2,2,3,4,5.5 stops along a scroll story
 * Add --still to see it with reduced motion, or --no3d to see it where WebGL is missing.
 * Set BASE for another address, such as the Vercel one. READ THE PICTURES. A clean report only means nothing crashed.
 */
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { browser, READY } from "./browser.mjs";
import { load } from "./load.mjs";

const args = process.argv.slice(2);
const k = args.indexOf("--t");
const ts = k < 0 ? null : args.splice(k, 2)[1].split(",").map(Number);
const flag = (n) => args.includes(n) && !!args.splice(args.indexOf(n), 1);
const still = flag("--still"), no3d = flag("--no3d");
const [out, ...given] = args;
if (!out) {
  console.error("Usage: node scripts/look.mjs <folder> [route ...] [--t 0,1,2] [--still] [--no3d]");
  process.exit(1);
}
const dir = resolve(out);
mkdirSync(dir, { recursive: true });
const base = process.env.BASE ?? "http://localhost:3000";
const { projects, mapped } = await load("src/data/projects.ts");
const one = projects.find((p) => mapped.includes(p.slug)), other = projects.find((p) => !mapped.includes(p.slug));
// Git Bash on Windows turns "/about" into "C:/Program Files/Git/about", so a route can also be given bare, as in: home about contact
const clean = (r) => `/${r.replace(/^[A-Z]:\/(?:.*\/)?Git(?=\/|$)/i, "").replace(/^\/+/, "")}`.replace(/^\/home$/, "/");
const routes = given.length ? given.map(clean) : ["/", "/projects", ...[one, other].filter(Boolean).map((p) => `/projects/${p.slug}`), "/about", "/contact"];
let bad = 0;
// Runs before each page's own scripts, so that errors while it loads are caught too.
const init = join(mkdtempSync(join(tmpdir(), "look-")), "init.js");
writeFileSync(
  init,
  `window.__e=[];addEventListener("error",e=>e.message&&__e.push(e.message));addEventListener("unhandledrejection",e=>__e.push(String(e.reason)));` +
    (no3d ? `const g=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(k,...a){return /webgl/.test(k)?null:g.call(this,k,...a)};` : ""),
);

// Desktop and phone don't depend on each other, so they run side by side.
await Promise.all(
  [["desk", 1440, 900], ["phone", 390, 844]].map(async ([kind, w, h]) => {
    const b = browser(`look-${kind}-${process.pid}`, { init, still });
    try {
      for (const r of routes) {
        const name = `${kind}${r === "/" ? "-home" : r.replace(/\W+/g, "-")}${still ? "-still" : ""}${no3d ? "-no3d" : ""}`;
        await b.open(base + r, w, h);
        const story = !still && !no3d && b.js(`!!document.querySelector("#walk canvas")`) === true;
        if (story && !(await b.until(READY))) {
          console.log(`${name}: the 3D scene did not start`);
          bad++;
        }
        if (ts && story)
          for (const t of ts) {
            await b.to(t);
            b.shot(join(dir, `${name}-t${t}.png`));
          }
        else {
          b.js(`(async()=>{for(let y=0;y<document.body.scrollHeight;y+=innerHeight*2){scrollTo(0,y);await new Promise(r=>setTimeout(r,60))}scrollTo(0,0)})()`);
          await b.sleep(1200);
          b.shot(join(dir, `${name}.png`), !story);
        }
        // A model lower down only draws while it can be seen, so a full page shows it blank. It gets its own picture.
        if (!ts && b.js(`(()=>{const c=[...document.querySelectorAll("canvas")].find(c=>!c.closest("#walk"));c?.scrollIntoView({block:"center"});return !!c})()`) === true) {
          await b.sleep(5000);
          b.shot(join(dir, `${name}-model.png`));
        }
        const seen = b.js(`({wide:document.documentElement.scrollWidth-innerWidth,broken:[...document.images].filter(i=>i.complete&&!i.naturalWidth).map(i=>i.src),errors:window.__e,h1:document.querySelectorAll("h1").length,title:document.title})`);
        const say = [];
        if (seen.wide > 1) say.push(`scrolls sideways by ${seen.wide}px`);
        if (seen.broken?.length) say.push(`broken pictures: ${seen.broken.join(", ")}`);
        if (seen.errors?.length) say.push(`script errors: ${seen.errors.join("; ")}`);
        if (!seen.h1) say.push("no main heading");
        if (/404|error/i.test(seen.title ?? "")) say.push(`title is "${seen.title}"`);
        bad += say.length;
        console.log(`${name}: ${say.join(". ") || "nothing broken"}`);
      }
    } finally {
      b.close();
    }
  }),
);
console.log(`Pictures are in ${dir}`);
process.exit(bad ? 1 : 0);
