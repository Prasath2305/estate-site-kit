/**
 * Builds public/textures/*.webp from CC0 texture sets on Poly Haven (https://polyhaven.com, all CC0).
 *
 *   node models/textures.mjs
 *
 * Each set becomes two files. `<name>.webp` is the surface's detail: its brightness divided by its
 * own average, so 128 means "no change" and the colour of the material in the scene still decides the
 * tone. `<name>-n.webp` is its normal map, OpenGL convention. The scene projects both in world space,
 * so models need no UVs. Uses sharp, which comes with Next, at build time only.
 */
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const out = join(fileURLToPath(new URL(".", import.meta.url)), "../public/textures");
mkdirSync(out, { recursive: true });

/** Name in the scene, Poly Haven id, size in pixels, and whether to turn it a quarter so its grain runs across. */
const sets = [
  ["asphalt", "asphalt_05", 512, false],
  ["soil", "red_dirt_mud_01", 512, false],
  ["plaster", "white_plaster_02", 512, false],
  ["timber", "wood_table_001", 512, true],
  ["concrete", "concrete_floor_worn_001", 512, false],
];

const get = async (url) => {
  const r = await fetch(url, { headers: { "User-Agent": "texture-build-script" } });
  if (!r.ok) throw new Error(`${url}: ${r.status}`);
  return r;
};

for (const [name, id, size, turn] of sets) {
  const files = await (await get(`https://api.polyhaven.com/files/${id}`)).json();
  const load = async (key) => {
    const buf = Buffer.from(await (await get(files[key]["1k"].jpg.url)).arrayBuffer());
    let img = sharp(buf).resize(size, size);
    if (turn) img = img.rotate(90);
    return img.removeAlpha().raw().toBuffer({ resolveWithObject: true });
  };

  // Detail: mostly brightness over its average, with half of the texture's own colour shifts, at half
  // scale so 128 is no change. Taken from the stored (sRGB) values, which keeps dark woods from blowing up.
  const { data, info } = await load("Diffuse");
  const n = info.width * info.height;
  const mean = [0, 0, 0];
  let lm = 0;
  for (let i = 0; i < n * 3; i++) mean[i % 3] += data[i] / 255 / n;
  const lum = (i) => (0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]) / 255;
  for (let i = 0; i < n * 3; i += 3) lm += lum(i) / n;
  const d = Buffer.alloc(n * 3);
  for (let i = 0; i < n * 3; i += 3) {
    const l = lum(i) / lm;
    for (let c = 0; c < 3; c++) {
      const own = data[i + c] / 255 / mean[c];
      const v = l * (1 + 0.5 * (own / Math.max(l, 0.01) - 1));
      d[i + c] = Math.max(0, Math.min(255, Math.round(v * 0.5 * 255)));
    }
  }
  await sharp(d, { raw: { width: info.width, height: info.height, channels: 3 } }).webp({ quality: 74 }).toFile(join(out, `${name}.webp`));

  const nor = await load("nor_gl");
  // A quarter turn clockwise of the picture turns the slopes it stores as well: (x, y) becomes (y, -x).
  if (turn)
    for (let i = 0; i < nor.data.length; i += 3) {
      const [x, y] = [nor.data[i], nor.data[i + 1]];
      nor.data[i] = y;
      nor.data[i + 1] = 255 - x;
    }
  await sharp(nor.data, { raw: { width: nor.info.width, height: nor.info.height, channels: 3 } }).webp({ quality: 80 }).toFile(join(out, `${name}-n.webp`));
  console.log(name, id);
}
