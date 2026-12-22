/**
 * Builds public/models/*.glb from the .sculta files here.
 *
 *   node models/build.mjs            all models
 *   node models/build.mjs villa-a    one model
 *
 * Sculta (https://github.com/wrong-nebula/sculta) is a GPL-3.0 command line tool. It runs
 * here, at build time, and nothing of it is shipped with the site. Set SCULTA to a local copy
 * of its cli file, or leave it unset to fetch the pinned version through npx.
 *
 * `@name` in a model stands for a material in the palette below.
 */
import { execFileSync } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import { fileURLToPath } from "node:url";

const VERSION = "0.4.7";
const here = fileURLToPath(new URL(".", import.meta.url));
const out = join(here, "../public/models");
const palette = {
  plaster: "color=(0.93,0.92,0.89), roughness=0.9",
  stone: "color=(0.70,0.69,0.67), roughness=0.95",
  clad: "color=(0.34,0.27,0.22), roughness=0.95",
  timber: "color=(0.47,0.29,0.19), roughness=0.62",
  timber_dark: "color=(0.35,0.21,0.14), roughness=0.75",
  glass: "color=(0.22,0.27,0.34), metallic=0.1, roughness=0.08",
  pane: "color=(0.80,0.88,0.90,0.30), roughness=0.05",
  metal: "color=(0.16,0.17,0.21), metallic=0.6, roughness=0.45",
  accent: "color=(0.72,0.58,0.36), roughness=0.85",
  tank: "color=(0.10,0.10,0.12), roughness=0.6",
  tile: "color=(0.60,0.31,0.22), roughness=0.85",
  wash: "color=(0.86,0.82,0.73), roughness=0.92",
  brass: "color=(0.70,0.57,0.35), metallic=0.5, roughness=0.4",
  letter: "color=(0.10,0.11,0.27), roughness=0.6",
  red: "color=(0.80,0.13,0.17), roughness=0.6",
  lamp: "color=(1.0,0.93,0.78), roughness=0.4",
  car: "color=(0.80,0.81,0.83), metallic=0.5, roughness=0.3",
  rubber: "color=(0.06,0.06,0.07), roughness=0.9",
  skin: "color=(0.46,0.29,0.19), roughness=0.8",
  hair: "color=(0.05,0.04,0.05), roughness=0.7",
  saree: "color=(0.36,0.10,0.16), roughness=0.75",
  shirt: "color=(0.80,0.84,0.90), roughness=0.85",
  trouser: "color=(0.17,0.19,0.27), roughness=0.9",
};

const cli = process.env.SCULTA
  ? [process.execPath, [process.env.SCULTA]]
  : ["npx", ["-y", `sculta-3d@${VERSION}`]];
const only = process.argv.slice(2);
const work = mkdtempSync(join(tmpdir(), "estate-models-"));

for (const f of readdirSync(here).filter((f) => f.endsWith(".sculta"))) {
  const name = basename(f, ".sculta");
  if (only.length && !only.includes(name)) continue;
  const src = readFileSync(join(here, f), "utf8").replace(/@(\w+)/g, (_, m) => {
    if (!palette[m]) throw new Error(`${f}: no material called ${m}`);
    return `mat("${m}", ${palette[m]})`;
  });
  const tmp = join(work, f);
  writeFileSync(tmp, src);
  const preview = process.env.PREVIEW ? ["--render", join(process.env.PREVIEW, `m-${name}.png`), "--view", process.env.VIEW ?? "iso"] : [];
  const log = execFileSync(cli[0], [...cli[1], "eval", "--strict", "--scene", "--out", join(out, `${name}.glb`), ...preview, tmp], { encoding: "utf8", shell: cli[0] === "npx", stdio: ["ignore", "pipe", "pipe"] });
  console.log(name, log.trim().split("\n").slice(-(process.env.TAIL ?? 2)).join("\n"));
}
