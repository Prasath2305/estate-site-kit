import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { Layout, Pt } from "@/data/projects";
import { brand } from "@/data/brand";
import { mark } from "@/data/logo";
import { site } from "@/data/site";
import { whole, type Kit } from "./kit";
import { glowTexture, leafTexture, weather } from "./materials";
import { bounds, centroid, grounds, housed, inside, onRoad, outside, places, seat, seeded, segments, toEdge } from "./plan";
import { palm, palmyra, tree, tuft } from "./planting";

export type Rand = () => number;
const UP = new THREE.Vector3(0, 1, 0);

export const flat = (poly: Pt[], y: number) =>
  new THREE.ShapeGeometry(new THREE.Shape(poly.map(([x, z]) => new THREE.Vector2(x, -z)))).rotateX(-Math.PI / 2).translate(0, y, 0);

export const shrink = (poly: Pt[], by: number): Pt[] => {
  const [cx, cy] = centroid(poly);
  const b = bounds(poly);
  const kx = 1 - (2 * by) / b.w, ky = 1 - (2 * by) / b.d;
  return poly.map(([x, y]) => [cx + (x - cx) * kx, cy + (y - cy) * ky]);
};

export const at = (x: number, y: number, z: number, rot = 0, sx = 1, sy = 1, sz = 1) =>
  new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(UP, rot), new THREE.Vector3(sx, sy, sz));

/** An edge of a polygon with the direction that points away from the middle. */
const outward = (a: Pt, b: Pt, mid: Pt) => {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  let nx = (b[1] - a[1]) / len, ny = -(b[0] - a[0]) / len;
  if ((mid[0] - a[0]) * nx + (mid[1] - a[1]) * ny > 0) [nx, ny] = [-nx, -ny];
  return { len, nx, ny, rot: -Math.atan2(b[1] - a[1], b[0] - a[0]) };
};

/** As `outward`, for land of any shape, where away from the middle is not always outside. */
const beyond = (a: Pt, b: Pt, land: Pt[]) => {
  const { len, nx, ny } = outward(a, b, centroid(land));
  const out = inside([(a[0] + b[0]) / 2 + nx, (a[1] + b[1]) / 2 + ny], land) ? -1 : 1;
  return { len, nx: nx * out, ny: ny * out };
};

/** A house in storeys, so it can come up one at a time. */
export type House = { group: THREE.Group; storeys: THREE.Group[] };
export function house(kit: Kit, s: ReturnType<typeof seat>, model = "villa-a"): House {
  const group = new THREE.Group();
  group.applyMatrix4(at(s.x, 0.1, s.z, s.rot, s.scale, 1, s.long));
  const storeys = [0, 1, 2, 3].map((i) => {
    const g = new THREE.Group();
    for (const p of kit.models[model].filter((x) => x.stage === i)) {
      const m = new THREE.Mesh(p.geo, kit.mats[p.mat]);
      m.castShadow = p.mat !== "pane";
      m.receiveShadow = true;
      g.add(m);
    }
    group.add(g);
    return g;
  });
  group.visible = false;
  return { group, storeys };
}

const FOOT = [0, 1.5, 11.5, 22.5];
/** Show a house part built: 0 is bare ground, 1 is the finished terrace. */
export function lift(h: House, up: number) {
  h.group.visible = up > 0.004;
  h.storeys.forEach((g, i) => {
    const p = Math.min(1, Math.max(0, up * 3.4 - i * 0.8));
    const e = p < 0.5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2;
    g.visible = p > 0.002;
    g.scale.y = Math.max(0.002, e);
    g.position.y = FOOT[i] * (1 - e);
  });
}

/** What a camera path asks of the land round it. */
export type Keep = {
  /** True where open country must stay clear of trees. */
  clear?: (p: Pt) => boolean;
  /** Palms placed by hand: x, z and turn. */
  palms?: [number, number, number][];
  /** Spots where a lamp post would stand in the shot: x, z and reach. */
  unlit?: [number, number, number][];
  /** Trees placed by hand: x, z and size. */
  trees?: [number, number, number][];
};
type Options = Keep & {
  /** The lighter build for phones. */
  light: boolean;
  radius: number;
  mid: Pt;
  /** The name on the gate, in up to two lines. None leaves the company's mark alone. */
  sign?: string[];
  /** How far off the hills stand. */
  far?: number;
  /** Colour of the open country. */
  ground?: string;
  /** Every plot has its house, as in a project that has closed. */
  closed?: boolean;
  /** Palmyras in place of coconut palms, as on dry land. */
  palmyras?: boolean;
};

/** Soft shade for the ground: a box that fades at every edge, or a strip that fades across only. */
function contactTexture(box: boolean) {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d")!, img = g.createImageData(64, 64);
  const fade = (u: number, edge: number) => {
    const d = Math.min(u, 1 - u) / edge;
    return d >= 1 ? 1 : d * d * (3 - 2 * d);
  };
  for (let y = 0; y < 64; y++)
    for (let x = 0; x < 64; x++) {
      const u = (x + 0.5) / 64, v = (y + 0.5) / 64;
      // Alpha maps are read from green.
      const a = box ? fade(u, 0.2) * fade(v, 0.2) : fade(v, 0.5) ** 1.6;
      img.data.set([0, Math.round(a * 255), 0, 255], (y * 64 + x) * 4);
    }
  g.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

/** A name plate: dark enamel with a cream rim and two lines of lettering too small to read. */
function plateTexture() {
  const c = document.createElement("canvas");
  c.width = 96;
  c.height = 64;
  const g = c.getContext("2d")!;
  g.fillStyle = brand.plate;
  g.fillRect(0, 0, 96, 64);
  g.strokeStyle = g.fillStyle = "#e8dcc0";
  g.lineWidth = 3;
  g.strokeRect(6, 6, 84, 52);
  g.fillRect(22, 21, 52, 7);
  g.fillRect(30, 36, 36, 5);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** A pulli kolam: loops drawn round a grid of dots, in white on nothing. */
function kolamTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d")!;
  g.strokeStyle = g.fillStyle = "rgba(250,248,240,.95)";
  g.lineWidth = 7;
  g.lineCap = "round";
  const n = 5, step = 40, o = 128 - ((n - 1) * step) / 2;
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++) {
      // Only the dots inside a diamond, as most kolams are.
      if (Math.abs(i - 2) + Math.abs(j - 2) > 2) continue;
      const x = o + i * step, y = o + j * step;
      g.beginPath();
      g.arc(x, y, 3.5, 0, Math.PI * 2);
      g.fill();
      g.beginPath();
      g.moveTo(x, y - step * 0.5);
      g.quadraticCurveTo(x + step * 0.5, y - step * 0.5, x + step * 0.5, y);
      g.quadraticCurveTo(x + step * 0.5, y + step * 0.5, x, y + step * 0.5);
      g.quadraticCurveTo(x - step * 0.5, y + step * 0.5, x - step * 0.5, y);
      g.quadraticCurveTo(x - step * 0.5, y - step * 0.5, x, y - step * 0.5);
      g.stroke();
    }
  // A border of petals round the whole.
  for (let a = 0; a < 16; a++) {
    const t = (a / 16) * Math.PI * 2, r = 108;
    g.beginPath();
    g.ellipse(128 + Math.cos(t) * r, 128 + Math.sin(t) * r, 12, 6, t, 0, Math.PI * 2);
    g.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** Where the words go on each gate and board. The models are in models/*.sculta. */
type Face = {
  w: number;
  h: number;
  at: [number, number, number];
  /** One line of text, for a beam. */
  line?: boolean;
  /** How tall the line is, as a share of the board. */
  fill?: number;
  ink?: string;
  back?: string;
  /** Beds to plant: from and to across the gate, how far out, and how high. */
  beds?: [number, number, number, number][];
};
const SIGNS: Record<string, Face> = {
  gate: { w: 14, h: 10.5, at: [-24.7, 8.6, 1.14], beds: [[-35.6, -18, 3.4, 1]] },
  // A gate modelled from a photograph: { w, h, at, line: true, ink, back } for lettering on a beam.
  board: { w: 12.6, h: 5.6, at: [0, 6.6, 0.24], line: true },
};

/** Builds everything that stands still: land, roads, walls, gate, houses and planting. */
export class Builder {
  readonly own: { dispose: () => void }[] = [];
  /** Additive materials that fade up after dark. */
  readonly glows: { mat: THREE.Material; max: number }[] = [];
  /** What each part of the build put in the scene, for scenes that bring it in over time. */
  readonly layers = new Map<string, THREE.Mesh[]>();
  private layer = "land";
  /** How many of the lamps are up yet, from 0 to 1. */
  lit = 1;
  /** The edge of every road, for laying drains along. */
  readonly edges: { x: number; z: number; nx: number; nz: number; rot: number; len: number }[] = [];
  /** The skyline is out past the fog, so its colour is mixed by hand. */
  hills: THREE.MeshBasicMaterial | null = null;
  private shrubs: THREE.Matrix4[] = [];

  private light: boolean;

  constructor(private scene: THREE.Scene, private layout: Layout, private kit: Kit, private rand: Rand, private opts: Options) {
    this.light = opts.light;
  }

  /** Start a named layer. Everything added after this belongs to it. */
  as(layer: string) {
    this.layer = layer;
    return this;
  }
  private keep<T extends THREE.Mesh>(m: T) {
    this.layers.set(this.layer, [...(this.layers.get(this.layer) ?? []), m]);
    return m;
  }
  /** Lamps and windows, from 0 by day to 1 after dark. */
  night(v: number) {
    for (const g of this.glows) g.mat.opacity = v * g.max * this.lit;
    this.kit.mats.lamp.emissive.set("#ffd08a");
    this.kit.mats.lamp.emissiveIntensity = v * 2.4;
  }

  all() {
    this.land();
    this.street();
    this.gate();
    this.lamps();
    this.homes();
    this.planting();
  }

  add(geo: THREE.BufferGeometry, mat: THREE.Material, cast = false, receive = true) {
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = cast;
    m.receiveShadow = receive;
    this.scene.add(m);
    this.own.push(geo);
    return this.keep(m);
  }

  many(geo: THREE.BufferGeometry, mat: THREE.Material, list: THREE.Matrix4[], cast = true, receive = true) {
    if (!list.length) return null;
    const m = new THREE.InstancedMesh(geo, mat, list.length);
    list.forEach((x, i) => m.setMatrixAt(i, x));
    m.castShadow = cast;
    m.receiveShadow = receive;
    m.frustumCulled = false;
    this.scene.add(m);
    this.own.push(m);
    return this.keep(m);
  }

  place(name: string, list: THREE.Matrix4[]) {
    if (list.length) for (const p of whole(this.kit.models[name])) this.many(p.geo, this.kit.mats[p.mat], list, p.mat !== "pane");
  }

  std(color: string, kind: Parameters<typeof weather>[1], more: THREE.MeshStandardMaterialParameters = {}) {
    const m = weather(new THREE.MeshStandardMaterial({ color, roughness: 1, ...more }), kind);
    this.own.push(m);
    return m;
  }

  private land() {
    const { layout: l, rand } = this;
    const far = this.opts.far ?? 2500;
    this.add(new THREE.PlaneGeometry(far * 3.6, far * 3.6).rotateX(-Math.PI / 2).translate(0, -0.35, 0), this.std(this.opts.ground ?? "#8b9750", "field"));
    const lawn = this.std("#7f9a48", "grass");
    this.as("lawn");
    grounds(l).forEach((g, i) => this.add(flat(g, -i * 0.02), lawn));

    // Low hills on the skyline, as there are south of Vandalur.
    const pos: number[] = [];
    const N = 180;
    const height = (i: number) => {
      const a = (i / N) * Math.PI * 2;
      return (far / 2500) * (6 + 92 * Math.max(0, Math.sin(a * 3 + 1.2) * 0.6 + Math.sin(a * 7) * 0.3 + Math.sin(a * 17) * 0.09));
    };
    const p = (k: number, y: number) => [Math.cos((k / N) * Math.PI * 2) * far, y, Math.sin((k / N) * Math.PI * 2) * far];
    // They stand in haze: clear at the ridge, gone at the foot.
    const haze: number[] = [];
    for (let i = 0; i < N; i++) {
      const a = height(i), b = height(i + 1);
      pos.push(...p(i, 0), ...p(i + 1, b), ...p(i, a), ...p(i, 0), ...p(i + 1, 0), ...p(i + 1, b));
      const [u, v] = [a, b].map((h) => Math.min(0.85, (h / 80) * (2500 / far)));
      for (const k of [0, v, u, 0, 0, v]) haze.push(1, 1, 1, k);
    }
    const hills = new THREE.BufferGeometry();
    hills.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    hills.setAttribute("color", new THREE.Float32BufferAttribute(haze, 4));
    const hm = (this.hills = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, fog: false, transparent: true, depthWrite: false, vertexColors: true }));
    this.own.push(hm);
    this.as("hills").add(hills, hm, false, false);

    this.as("road");
    const road = this.std("#6f6c68", "road", { roughness: 0.95 });
    // Each a hair above the last, and all of them under the kerbs.
    const step = Math.min(0.012, 0.22 / l.roads.length);
    [...l.roads, ...outside(l.slug)].forEach((r, i) => this.add(flat(r, 0.1 + i * step), road));

    this.as("paving");
    const paving = this.std("#b3ada1", "paving");
    const soil = this.std("#a98662", "soil");
    const lay = (list: THREE.BufferGeometry[], mat: THREE.Material) => {
      if (list.length) this.add(mergeGeometries(list)!, mat);
      list.forEach((g) => g.dispose());
    };
    const home = (x: Layout["plots"][number]) => housed(x, this.opts.closed);
    lay(l.plots.filter(home).map((x) => flat(shrink(x.poly, 0.2), 0.16)), paving);
    lay(l.plots.filter((x) => x.status === "booked" && !home(x)).map((x) => flat(shrink(x.poly, 1.4), 0.1)), soil);

    // Grass stands wherever nothing is built.
    const clear = l.plots.filter((x) => x.status !== "booked" && !home(x)).map((x) => x.poly).concat(l.green).map((poly) => ({ poly, b: bounds(poly) }));
    const tufts: THREE.Matrix4[] = [];
    const want = this.light ? 5000 : 17000;
    const b = bounds(grounds(l).flat());
    for (let i = 0; i < want * 4 && tufts.length < want; i++) {
      const q: Pt = [b.x0 + rand() * b.w, b.y0 + rand() * b.d];
      if (!clear.some(({ poly, b }) => q[0] > b.x0 && q[0] < b.x1 && q[1] > b.y0 && q[1] < b.y1 && inside(q, poly)) || onRoad(q, l)) continue;
      const s = 0.55 + rand() * 0.75;
      tufts.push(at(q[0], 0, q[1], rand() * 6.28, s * 1.5, s, s * 1.5));
    }
    const g = tuft(rand);
    this.own.push(g);
    this.as("grass").many(g, this.std("#86a24a", "blade", { side: THREE.DoubleSide }), tufts, false);
  }

  private street() {
    const l = this.layout;
    const streets = outside(l.slug);

    // Kerbs run down both sides of a road and stop wherever another road joins.
    const kerb: THREE.Matrix4[] = [];
    for (const r of l.roads)
      for (const [a, b] of segments(r)) {
        const { len, nx, ny, rot } = outward(a, b, centroid(r));
        const n = Math.max(1, Math.round(len / 4));
        for (let i = 0; i < n; i++) {
          const t = (i + 0.5) / n;
          const x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t;
          const past: Pt = [x + nx * 1.5, y + ny * 1.5];
          if (l.roads.some((o) => o !== r && inside(past, o)) || streets.some((o) => inside(past, o))) continue;
          this.edges.push({ x, z: y, nx, nz: ny, rot, len: len / n });
          kerb.push(at(x + nx * 0.3, 0.28, y + ny * 0.3, rot, len / n - 0.08, 0.56, 0.6));
        }
      }
    const box = new THREE.BoxGeometry(1, 1, 1);
    const km = new THREE.MeshStandardMaterial({ roughness: 0.9 });
    this.own.push(box, km);
    const ks = this.as("kerb").many(box, km, kerb);
    const c = new THREE.Color();
    kerb.forEach((_, i) => ks!.setColorAt(i, c.set(i % 2 ? "#d9d7d0" : "#55575e")));

    // Compound wall round the boundary, open only where a road leaves.
    const bays: THREE.Matrix4[] = [];
    for (const [g, a, b] of grounds(l).flatMap((g) => segments(g).map(([a, b]) => [g, a, b] as const))) {
      const { len, rot } = outward(a, b, centroid(g));
      const { nx, ny } = beyond(a, b, g);
      const n = Math.max(1, Math.round(len / 10));
      for (let i = 0; i < n; i++) {
        const p = (t: number, out: number): Pt => [a[0] + (b[0] - a[0]) * t + nx * out, a[1] + (b[1] - a[1]) * t + ny * out];
        if ([0.1, 0.5, 0.9].some((t) => onRoad(p((i + t) / n, 3), l) || grounds(l).some((o) => o !== g && inside(p((i + t) / n, 3), o)))) continue;
        const [x, y] = p((i + 0.5) / n, 0.8);
        bays.push(at(x, 0, y, rot, len / n / 10, 1, 1));
      }
    }
    this.as("wall").place("wall", bays);

    // Numbered boundary stones at the corners of every plot without a house.
    const stones: THREE.Matrix4[] = [], spots: Pt[] = [];
    for (const p of l.plots.filter((x) => !housed(x, this.opts.closed)))
      for (const [x, y] of shrink(p.poly, 0.5)) {
        if (spots.some((s) => Math.hypot(s[0] - x, s[1] - y) < 2.5)) continue;
        spots.push([x, y]);
        stones.push(at(x, 0, y, 0, 0.72, 0.62, 0.72));
      }
    this.as("stone").place("stone", stones);
  }

  private gate() {
    const { gates, board } = places[this.layout.slug];
    this.as("gate");
    const stand = (model: string, { x, z, rot }: { x: number; z: number; rot: number }) => {
      const g = at(x, 0, z, rot), face = SIGNS[model];
      this.place(model, [g]);
      const sign = this.add(new THREE.PlaneGeometry(face.w, face.h), this.sign(face));
      sign.position.set(...face.at).applyMatrix4(g);
      sign.rotation.y = rot;
      // Planting in the beds at its foot.
      for (const [from, to, out, up] of face.beds ?? [])
        for (let u = from; u <= to; u += 1.15) {
          const p = new THREE.Vector3(u, up, out + (this.rand() - 0.5) * 1.2).applyMatrix4(g);
          const s = 0.13 + this.rand() * 0.05;
          this.shrubs.push(at(p.x, p.y - 8.4 * s, p.z, this.rand() * 6, s, s, s));
        }
    };
    for (const gate of gates) stand(gate.model ?? "gate", gate);
    if (board) stand("board", board);
  }

  /** The words on a gate or a board: on a wall, the company's mark over the layout's name. On a beam, the name alone. */
  private sign(face: Face) {
    const c = document.createElement("canvas");
    c.width = face.line ? 2048 : 1024;
    c.height = Math.round((c.width * face.h) / face.w);
    const g = c.getContext("2d")!;
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    const fam = getComputedStyle(document.querySelector(".display") ?? document.body).fontFamily;
    const words = this.opts.sign ?? [];
    const ink = face.ink ?? brand.ink;
    let picture: HTMLImageElement | null = null;
    const paint = () => {
      g.fillStyle = face.back ?? brand.sign;
      g.fillRect(0, 0, c.width, c.height);
      g.fillStyle = ink;
      g.textAlign = "center";
      if (face.line) {
        const name = words.join(" ");
        g.textBaseline = "middle";
        g.font = `100px ${fam}`;
        const size = Math.min(c.height * (face.fill ?? 0.8), (c.width * 92) / g.measureText(name).width);
        g.font = `${size}px ${fam}`;
        g.fillText(name, c.width / 2, c.height * 0.53);
      } else {
        // On its own the mark is larger, and sits in the middle.
        const room = words.length ? { w: 520, h: 236, y: 70 } : { w: 680, h: 308, y: 200 };
        g.save();
        if (mark.paths.length) {
          const [x, y, w, h] = mark.viewBox.split(" ").map(Number);
          const s = Math.min(room.w / w, room.h / h);
          g.translate((c.width - w * s) / 2, room.y + (room.h - h * s) / 2);
          g.scale(s, s);
          g.translate(-x, -y);
          for (const p of mark.paths) {
            g.fillStyle = p.fill ?? ink;
            g.fill(new Path2D(p.d), p.rule ?? "nonzero");
          }
        } else if (picture) {
          const s = Math.min(room.w / picture.width, room.h / picture.height);
          g.drawImage(picture, (c.width - picture.width * s) / 2, room.y + (room.h - picture.height * s) / 2, picture.width * s, picture.height * s);
        } else {
          g.textBaseline = "middle";
          g.font = `100px ${fam}`;
          g.font = `${Math.min(room.h * 0.6, (room.w * 100) / g.measureText(site.name).width)}px ${fam}`;
          g.fillText(site.name, c.width / 2, room.y + room.h / 2);
        }
        g.restore();
        g.font = `${Math.max(0, ...words.map((w) => w.length)) > 8 ? 128 : 156}px ${fam}`;
        words.forEach((w, i) => g.fillText(w, 512, 520 + i * 160));
      }
      t.needsUpdate = true;
    };
    paint();
    if (!face.line && !mark.paths.length && mark.image) {
      const img = new Image();
      img.onload = () => {
        picture = img;
        paint();
      };
      img.src = mark.image.src;
    }
    document.fonts?.load(`100px ${fam}`).then(paint, () => {});
    const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 });
    this.own.push(t, m);
    return m;
  }

  /** Street lights, with a pool of light under each after dark. */
  private lamps() {
    const l = this.layout;
    const { gates } = places[l.slug];
    const posts: THREE.Matrix4[] = [], pools: THREE.Matrix4[] = [], halos: THREE.Vector3[] = [];
    const long = (s: readonly [Pt, Pt]) => Math.hypot(s[1][0] - s[0][0], s[1][1] - s[0][1]);
    const corners = (a: Pt, b: Pt) => {
      const dx = b[0] - a[0], dy = b[1] - a[1], q = dx * dx + dy * dy;
      return l.plots.flatMap((p) => p.poly).flatMap(([x, y]) => {
        const t = ((x - a[0]) * dx + (y - a[1]) * dy) / q;
        return t > 0.02 && t < 0.98 && Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t) < 3 ? [t] : [];
      });
    };
    for (const r of l.roads) {
      const [a, b] = segments(r).reduce((x, s) => (long(s) > long(x) ? s : x));
      const { len, nx, ny } = outward(a, b, centroid(r));
      const n = Math.max(1, Math.round(len / 78));
      for (let i = 0; i < n; i++) {
        // Posts stand on the line between two plots, never in front of one.
        const want = (i + 0.5) / n;
        const t = corners(a, b).reduce((x, c) => (Math.abs(c - want) < Math.abs(x - want) ? c : x), want > 0.5 ? 0.97 : 0.03);
        const x = a[0] + (b[0] - a[0]) * t + nx * 1.6, y = a[1] + (b[1] - a[1]) * t + ny * 1.6;
        if (onRoad([x, y], l) || gates.some((g) => Math.hypot(x - g.x, y - g.z) < 22)) continue;
        if (this.opts.unlit?.some(([a, b, r]) => Math.hypot(x - a, y - b) < r)) continue;
        posts.push(at(x, 0, y, Math.atan2(ny, -nx)));
        pools.push(at(x - nx * 8, 0.42, y - ny * 8, 0, 58, 1, 58));
        halos.push(new THREE.Vector3(x - nx * 5.7, 22.3, y - ny * 5.7));
      }
    }
    this.as("lamp").place("lamp", posts);
    const glow = glowTexture();
    const soft = { map: glow, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0, fog: false };
    const pool = new THREE.MeshBasicMaterial({ ...soft, color: "#ffbf73" });
    const halo = new THREE.PointsMaterial({ ...soft, color: "#ffd9a0", size: 7 });
    const disc = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    this.many(disc, pool, pools, false, false);
    const hg = new THREE.BufferGeometry().setFromPoints(halos);
    this.scene.add(new THREE.Points(hg, halo));
    this.own.push(glow, pool, halo, disc, hg);
    this.glows.push({ mat: pool, max: 0.8 }, { mat: halo, max: 0.9 });
  }

  private homes() {
    const { layout: l, rand } = this;
    const lots: Record<string, THREE.Matrix4[]> = { "villa-a": [], "villa-b": [], "villa-c": [] };
    const low: THREE.Matrix4[] = [], footing: THREE.Matrix4[] = [], cars: THREE.Matrix4[] = [], scooters: THREE.Matrix4[] = [], plates: THREE.Matrix4[] = [], meters: THREE.Matrix4[] = [], under: THREE.Matrix4[] = [], along: THREE.Matrix4[] = [], kolams: THREE.Matrix4[] = [];
    const run = (list: THREE.Matrix4[], a: Pt, b: Pt, h: number, w: number) => {
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (len <= 0.5) return;
      const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2, r = -Math.atan2(b[1] - a[1], b[0] - a[0]);
      list.push(at(mx, h / 2, mz, r, len, h, w));
      // Shade on the ground where a yard wall meets it.
      if (list === low) along.push(at(mx, 0.3, mz, r, len + 0.6, 1, 3.6));
    };
    let k = 0;
    for (const p of l.plots) {
      const s = seat(p, l.up);
      const fx = Math.sin(s.rot), fz = Math.cos(s.rot);
      const local = (x: number, z: number): Pt => [s.x + fz * x + fx * z, s.z - fx * x + fz * z];
      const home = housed(p, this.opts.closed);
      if (home) {
        lots[["villa-b", "villa-c", "villa-a"][k % 3]].push(at(s.x, 0.1, s.z, s.rot, s.scale, 1, s.long));
        // Shade under the house, a little wider than its plinth, just above the yard paving.
        under.push(at(s.x - fx * 16 * s.long, 0.32, s.z - fz * 16 * s.long, s.rot, 20.6 * s.scale + 5, 1, 20.6 * s.long + 5));
        // A low yard wall with a gap for the gate.
        for (const [a, b] of segments(shrink(p.poly, 0.7))) {
          const front = ((a[0] + b[0]) / 2 - s.x) * fx + ((a[1] + b[1]) / 2 - s.z) * fz > -2;
          const t = (f: number): Pt => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
          if (front) {
            run(low, t(0), t(0.26), 4.6, 0.5);
            run(low, t(0.7), t(1), 4.6, 0.5);
            // The family's name plate on the pier beside the gate.
            const [nx, nz] = t(0.2);
            plates.push(at(nx + fx * 0.29, 3.3, nz + fz * 0.29, s.rot, 1.5, 0.95, 0.06));
            // And the electricity meter box on the pier across the gate.
            const [mx, mz] = t(0.76);
            meters.push(at(mx + fx * 0.4, 2.9, mz + fz * 0.4, s.rot, 1.15, 1.5, 0.32));
            // A kolam drawn in rice flour outside every other gate.
            if (k % 2 === 0) {
              const [x, z] = t(0.48);
              kolams.push(at(x + fx * 3, 0.19, z + fz * 3, s.rot));
            }
            // Houses without a car keep a scooter on its stand inside the gate, along the wall,
            // in the four feet every villa model leaves before its steps.
            if (k % 3 === 2) {
              const [x, z] = t(0.6);
              scooters.push(at(x - fx * 1.6, 0.12, z - fz * 1.6, s.rot + Math.PI / 2 + 0.06));
            }
          } else run(low, a, b, 4.6, 0.5);
        }
        // Houses without a kolam at the gate or a scooter in the yard have one at the foot of the steps.
        if (k % 2 === 1 && k % 3 !== 2) {
          const [x, z] = local((k % 3 === 0 ? -5 : 0) * s.scale, -2.4 * s.long);
          kolams.push(at(x, 0.34, z, s.rot, 0.56, 1, 0.56));
        }
        if (k % 3 === 1) {
          const [x, z] = local(s.front * 0.24, 4.4);
          cars.push(at(x, 0.12, z, s.rot + Math.PI / 2));
        }
        k++;
      }
      if (p.status === "booked" && !home) {
        const w = 10 * s.scale, d0 = -6, d1 = -6 - 19 * s.long, dm = (d0 + d1) / 2;
        segments([local(-w, d0), local(w, d0), local(w, d1), local(-w, d1)]).forEach(([a, b]) => run(footing, a, b, 1.5, 0.9));
        run(footing, local(0, d0), local(0, d1), 1.5, 0.9);
        run(footing, local(-w, dm), local(w, dm), 1.5, 0.9);
        for (const x of [-w, 0, w])
          for (const z of [d0, dm, d1]) {
            const [px, pz] = local(x, z);
            footing.push(at(px, 2.6 - rand() * 0.2, pz, s.rot, 0.9, 5.2, 0.9));
          }
      }
    }
    this.as("house");
    for (const [name, list] of Object.entries(lots)) this.place(name, list);
    if (kolams.length) {
      const map = kolamTexture();
      const mat = new THREE.MeshStandardMaterial({ map, transparent: true, alphaTest: 0.25, roughness: 1, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
      const geo = new THREE.PlaneGeometry(4.6, 4.6).rotateX(-Math.PI / 2);
      this.own.push(map, mat, geo);
      this.as("kolam").many(geo, mat, kolams, false, true);
    }
    if (under.length) {
      const flat = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
      const box = contactTexture(true), strip = contactTexture(false);
      const dark = (map: THREE.Texture, opacity: number) =>
        new THREE.MeshBasicMaterial({ color: "#1c1a16", alphaMap: map, transparent: true, opacity, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
      const a = dark(box, 0.42), b = dark(strip, 0.3);
      this.own.push(flat, box, strip, a, b);
      this.as("contact").many(flat, a, under, false, false);
      this.many(flat, b, along, false, false);
    }
    if (meters.length) {
      const geo = new THREE.BoxGeometry(1, 1, 1);
      this.own.push(geo);
      this.as("yard").many(geo, this.std("#8b9093", "wall", { roughness: 0.6, metalness: 0.3 }), meters, false, false);
    }
    if (plates.length) {
      const map = plateTexture();
      const mat = new THREE.MeshStandardMaterial({ map, roughness: 0.5, metalness: 0.2 });
      const geo = new THREE.BoxGeometry(1, 1, 1);
      this.own.push(map, mat, geo);
      this.as("yard").many(geo, mat, plates, false, false);
    }
    this.as("car").place("car", cars);
    this.place("scooter", scooters);
    const box = new THREE.BoxGeometry(1, 1, 1);
    this.own.push(box);
    this.as("yard").many(box, this.kit.mats.plaster, low);
    this.as("footing").many(box, this.kit.mats.stone, footing);
  }

  private planting() {
    const { layout: l, rand, light } = this;
    const { gates } = places[l.slug];
    const streets = outside(l.slug), land = grounds(l);
    const round: THREE.Matrix4[][] = [[], []], tall: THREE.Matrix4[] = [], rain: THREE.Matrix4[] = [];
    // Its own random numbers for the rain trees, so every other tree stays where it was.
    const pick = seeded(l.slug.length * 977 + 3);
    const put = (x: number, z: number, s: number) => round[rand() > 0.5 ? 1 : 0].push(at(x, -0.2, z, rand() * 6.28, s, s * (0.9 + rand() * 0.25), s));
    const free = (p: Pt, d: number) => !onRoad(p, l) && gates.every((g) => Math.hypot(p[0] - g.x, p[1] - g.z) > 46) && l.roads.every((r) => toEdge(p, r) > d) && streets.every((r) => toEdge(p, r) > d);

    // A belt outside the wall, and young trees along the green strips.
    for (const [g, a, b] of land.flatMap((g) => segments(g).map(([a, b]) => [g, a, b] as const))) {
      const { len, nx, ny } = beyond(a, b, g);
      for (let d = 12; d < len; d += 22 + rand() * 12) {
        const out = 11 + rand() * 6;
        const p: Pt = [a[0] + ((b[0] - a[0]) * d) / len + nx * out, a[1] + ((b[1] - a[1]) * d) / len + ny * out];
        if (free(p, 9) && !(land.length > 1 && land.some((o) => inside(p, o) || toEdge(p, o) < 8))) put(...p, 0.62 + rand() * 0.4);
      }
    }
    for (const s of l.green) {
      const b = bounds(s);
      for (let i = 0; i < 14; i++) {
        const p: Pt = [b.x0 + rand() * b.w, b.y0 + rand() * b.d];
        if (inside(p, s) && toEdge(p, s) > 2 && !onRoad(p, l) && rand() > 0.55) put(...p, 0.4 + rand() * 0.2);
      }
    }

    for (const [x, z, s] of this.opts.trees ?? []) put(x, z, s);

    // Open country beyond, left clear where a camera flies in.
    const boxes = land.map(bounds);
    const want = light ? 190 : 420;
    for (let i = 0, n = 0; i < 4000 && n < want; i++) {
      const a = rand() * 6.28, r = this.opts.radius * 1.02 + Math.pow(rand(), 1.25) * 1150;
      const p: Pt = [this.opts.mid[0] + Math.cos(a) * r, this.opts.mid[1] + Math.sin(a) * r];
      if (boxes.some((bb) => p[0] > bb.x0 - 22 && p[0] < bb.x1 + 22 && p[1] > bb.y0 - 22 && p[1] < bb.y1 + 22)) continue;
      if (streets.some((r) => inside(p, r) || toEdge(p, r) < 16) || !free(p, 14)) continue;
      if (this.opts.clear?.(p)) continue;
      n++;
      if (rand() < 0.3) tall.push(at(p[0], -0.4, p[1], rand() * 6.28, 1, 0.8 + rand() * 0.5, 1));
      else if (pick() < 0.32 && !boxes.some((bb) => p[0] > bb.x0 - 34 && p[0] < bb.x1 + 34 && p[1] > bb.y0 - 34 && p[1] < bb.y1 + 34) && free(p, 26)) {
        const s = 1.3 + pick() * 0.6;
        rain.push(at(p[0], -0.2, p[1], pick() * 6.28, s, s * (0.78 + pick() * 0.16), s));
        // Draw the four numbers put() would have, so what follows is unchanged.
        for (let j = 0; j < 4; j++) rand();
      } else put(...p, 0.85 + rand() * 0.85);
    }
    for (const [x, z, r] of this.opts.palms ?? []) tall.push(at(x, -0.3, z, r, 1, 0.95, 1));

    const leaves = leafTexture(rand);
    const lm = this.std("#8fb04f", "leaf", { map: leaves, alphaTest: 0.42, side: THREE.DoubleSide, vertexColors: true, roughness: 0.85 });
    const fm = this.std("#94ae52", "leaf", { side: THREE.DoubleSide, vertexColors: true, roughness: 0.8 });
    const wm = new THREE.MeshStandardMaterial({ color: "#7d6b58", roughness: 1 });
    this.own.push(leaves, wm);
    this.as("tree");
    const shades = ["#ffffff", "#e4efcf", "#f4ecc8", "#d3e2c4"];
    const c = new THREE.Color();
    // Neem for about half the second kind of round tree, chosen with its own random numbers.
    const nm = seeded(l.slug.length * 613 + 11);
    const neem = round[1].filter(() => nm() < 0.45);
    round[1] = round[1].filter((x) => !neem.includes(x));
    round.forEach((list, i) => {
      const t = tree(rand, light ? 54 : 84);
      const all = i === 0 ? [...list, ...this.shrubs] : list;
      const m = this.many(t.leaves, lm, all);
      all.forEach((_, j) => m?.setColorAt(j, c.set(shades[Math.floor(rand() * 4)])));
      this.many(t.wood, wm, list);
      this.own.push(t.leaves, t.wood);
    });
    // The numbers the neem would have drawn for their colours, so what follows is unchanged.
    neem.forEach(() => rand());
    if (neem.length) {
      const t = tree(nm, light ? 70 : 110, "neem");
      const m = this.many(t.leaves, lm, neem);
      neem.forEach((_, j) => m?.setColorAt(j, c.set(shades[Math.floor(nm() * 4)]).multiplyScalar(0.8)));
      this.many(t.wood, wm, neem);
      this.own.push(t.leaves, t.wood);
    }
    if (rain.length) {
      const t = tree(pick, light ? 70 : 110, "rain");
      const m = this.many(t.leaves, lm, rain);
      rain.forEach((_, j) => m?.setColorAt(j, c.set(shades[Math.floor(pick() * 4)]).multiplyScalar(0.92)));
      this.many(t.wood, wm, rain);
      this.own.push(t.leaves, t.wood);
    }
    const p = (this.opts.palmyras ? palmyra : palm)(rand);
    this.own.push(p.leaves, p.wood);
    this.as("palm").many(p.leaves, fm, tall);
    this.many(p.wood, wm, tall);
    this.bougainvillea(leaves, lm, free);
  }

  /** Bougainvillea over the compound wall here and there: a green bush with magenta through it. */
  private bougainvillea(leaves: THREE.Texture, green: THREE.Material, free: (p: Pt, d: number) => boolean) {
    // Its own random numbers, so the rest of the planting stays where it was.
    const rand = seeded(this.layout.slug.length * 131 + 7), l = this.layout;
    const bush: THREE.Matrix4[] = [], flower: THREE.Matrix4[] = [];
    for (const [g, a, b] of grounds(l).flatMap((g) => segments(g).map(([a, b]) => [g, a, b] as const))) {
      const { len, nx, ny } = beyond(a, b, g);
      for (let d = 8; d < len - 8; d += 14 + rand() * 26) {
        if (rand() > (this.light ? 0.3 : 0.55)) continue;
        const p: Pt = [a[0] + ((b[0] - a[0]) * d) / len - nx * 1.6, a[1] + ((b[1] - a[1]) * d) / len - ny * 1.6];
        if (!free(p, 5)) continue;
        const s = 0.36 + rand() * 0.12, r = rand() * 6.28;
        bush.push(at(p[0], -0.6, p[1], r, s, s * 0.85, s));
        // The flowers ride higher and spill over the wall.
        flower.push(at(p[0] + nx * 0.8, -0.2, p[1] + ny * 0.8, r + 1.3, s * 1.1, s * 0.85, s * 1.1));
      }
    }
    if (!bush.length) return;
    const t = tree(rand, this.light ? 30 : 46);
    const pink = this.std("#de4d91", "leaf", { map: leaves, alphaTest: 0.42, side: THREE.DoubleSide, vertexColors: true, roughness: 0.8 });
    this.own.push(t.leaves, t.wood);
    this.as("bloom").many(t.leaves, green, bush);
    this.many(t.leaves, pink, flower);
  }
}
