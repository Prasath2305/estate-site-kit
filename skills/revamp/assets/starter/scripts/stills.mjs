/**
 * Renders the pictures the site needs from its own 3D scenes, with the text hidden.
 *   node scripts/stills.mjs home                 public/img/home/*.jpg
 *   node scripts/stills.mjs <project-slug> [t]   public/img/estate/<slug>.jpg, the poster for its walk
 * Needs the dev server or `npm start` running. Set BASE for another address. Run it again after any
 * change to the colours, the logo, the camera or the plan, or the stills will show the old one.
 */
import { mkdirSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import sharp from "sharp";
import { browser, READY } from "./browser.mjs";
import { root } from "./load.mjs";

const [what = "home", at] = process.argv.slice(2);
const base = process.env.BASE ?? "http://localhost:3000";
const tmp = mkdtempSync(join(tmpdir(), "stills-"));
const b = browser(`stills-${process.pid}`);
const home = [["dawn", 0], ["survey", 0.8], ["layout", 1.75], ["house", 3.0], ["street", 3.95]];
const shots = what === "home" ? home.map(([n, t]) => [`img/home/${n}.jpg`, t]) : [[`img/estate/${what}.jpg`, +(at ?? 0)]];

try {
  await b.open(`${base}${what === "home" ? "/" : `/projects/${what}`}?quality=full`, 1920, 1080);
  if (!(await b.until(READY))) throw new Error("The 3D scene did not start. Is WebGL available in this browser?");
  b.js(`(()=>{const s=document.createElement("style");s.textContent="html{scrollbar-width:none!important;scrollbar-gutter:auto!important} body *{visibility:hidden!important} #walk canvas{visibility:visible!important}";document.head.append(s)})()`);
  for (const [file, t] of shots) {
    await b.to(t);
    const png = join(tmp, `${t}.png`), out = join(root, "public", file);
    b.shot(png);
    mkdirSync(join(out, ".."), { recursive: true });
    await sharp(png).resize(1920).jpeg({ quality: 78, mozjpeg: true }).toFile(out);
    if (file.endsWith("home/street.jpg")) await sharp(png).resize(1200, 630, { fit: "cover" }).jpeg({ quality: 80, mozjpeg: true }).toFile(join(out, "../share.jpg"));
    console.log(`public/${file}`);
  }
} finally {
  b.close();
}
