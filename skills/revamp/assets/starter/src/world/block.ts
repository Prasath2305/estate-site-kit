import * as THREE from "three";
import type { Block, FlatType } from "@/data/flats";
import { brand } from "@/data/brand";
import type { Layout, Pt } from "@/data/projects";
import { at, Builder, flat } from "./build";
import type { Controls } from "./controls";
import type { Kit } from "./kit";
import { leafTexture, weather } from "./materials";
import { bounds, centroid, seeded, segments, toEdge } from "./plan";
import { tree } from "./planting";
import { pose, smooth, Stage, type Pose } from "./stage";

/** A polygon raised into a solid, from y0 up by h. */
const prism = (poly: Pt[], y0: number, h: number) =>
  new THREE.ExtrudeGeometry(new THREE.Shape(poly.map(([x, z]) => new THREE.Vector2(x, z))), { depth: h, bevelEnabled: false, curveSegments: 1 }).rotateX(Math.PI / 2).translate(0, y0 + h, 0);

/** A box from one corner of the plan to another, between two heights. */
const slab = (x0: number, z0: number, x1: number, z1: number, y0: number, y1: number) =>
  at((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, 0, Math.abs(x1 - x0), y1 - y0, Math.abs(z1 - z0));

/** A box along the edge a-b, sticking out by `out` on the side away from `mid`. */
const along = (a: Pt, b: Pt, mid: Pt, y0: number, y1: number, thick: number, out = 0) => {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  let nx = (b[1] - a[1]) / len, nz = -(b[0] - a[0]) / len;
  if ((mid[0] - a[0]) * nx + (mid[1] - a[1]) * nz > 0) [nx, nz] = [-nx, -nz];
  const c: Pt = [(a[0] + b[0]) / 2 + nx * out, (a[1] + b[1]) / 2 + nz * out];
  return at(c[0], (y0 + y1) / 2, c[1], -Math.atan2(b[1] - a[1], b[0] - a[0]), len, y1 - y0, thick);
};

type Events = { onHover?: (id: string | null) => void };
type Volume = { id: string; floor: number; mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; c: Pt; glow: number };

/**
 * A block of flats, raised from its typical floor plan. Pick a floor and the ones above lift away,
 * so the flats on it can be seen from above. Plain three.js, no React inside.
 */
export class BlockScene extends Stage {
  protected built: Builder;
  private floors: THREE.Group[] = [];
  private top = new THREE.Group();
  private volumes: Volume[] = [];
  private floor: number | null = null;
  private flat: string | null = null;
  private hover: string | null = null;
  private moved = 0;
  private now: { spin: number; tilt: number; zoom: number; y: number; r: number; cover: number };
  private height: number;

  constructor(canvas: HTMLCanvasElement, private plan: Block, private kit: Kit, private ev: Events, private opts: { ctl: Controls; light?: boolean }) {
    super(canvas, !!opts.light, 4000);
    const b = bounds(plan.outline);
    this.radius = 95;
    this.mid = [0, 0];
    this.height = plan.stilt + plan.floors * plan.storey;
    const c = opts.ctl;
    this.now = { spin: c.spin, tilt: c.tilt, zoom: c.zoom, y: this.height * 0.45, r: 170, cover: 0 };
    const o = (poly: Pt[]): Pt[] => poly.map(([x, z]) => [x - b.cx, z - b.cy]);
    const site: Layout = { slug: plan.slug, up: plan.up, plots: [], roads: [], green: [], boundary: o(plan.outline) };
    this.built = new Builder(this.scene, site, kit, seeded(41), { light: this.light, radius: 400, mid: [0, 0] });
    this.raise(o);
  }

  private raise(o: (poly: Pt[]) => Pt[]) {
    const B = this.built, P = this.plan, rand = seeded(9);
    const outline = o(P.outline), mid = centroid(outline);
    const ob = bounds(outline);
    const white = B.std("#eceae4", "wall"), beige = B.std("#dccfba", "wall"), grey = B.std("#66615e", "wall"), timber = B.std("#8b5a3b", "timber");
    const metal = new THREE.MeshStandardMaterial({ color: "#232429", metalness: 0.5, roughness: 0.45 });
    const glass = weather(new THREE.MeshStandardMaterial({ color: "#36404d", metalness: 0.1, roughness: 0.12 }), "glass");
    const ink = new THREE.LineBasicMaterial({ color: brand.ink });
    B.own.push(metal, glass, ink);
    const cube = new THREE.BoxGeometry(1, 1, 1);
    B.own.push(cube);
    const into = (g: THREE.Group, m: THREE.Object3D | null) => {
      if (m) g.add(m);
    };

    // The ground, a paved yard and its wall, with a way in on the west side.
    B.add(new THREE.PlaneGeometry(6000, 6000).rotateX(-Math.PI / 2).translate(0, -0.35, 0), B.std("#8b9750", "field"));
    const yard: Pt[] = [[ob.x0 - 16, ob.y0 - 26], [ob.x1 + 16, ob.y0 - 26], [ob.x1 + 16, ob.y1 + 14], [ob.x0 - 16, ob.y1 + 14]];
    B.add(flat(yard, 0.04), B.std("#b3ada1", "paving"));
    const wall: THREE.Matrix4[] = [];
    segments(yard).forEach(([a, b2], i) => {
      if (i !== 0) return void wall.push(along(a, b2, [0, 0], 0, 5, 0.75));
      // The front wall, with a gap for the gate in the middle.
      const m = (a[0] + b2[0]) / 2;
      wall.push(along(a, [m - 9, a[1]], [0, 0], 0, 5, 0.75), along([m + 9, a[1]], b2, [0, 0], 0, 5, 0.75));
    });
    B.many(cube, white, wall);
    B.place("lamp", [at(-11, 0, ob.y0 - 27.5, 0), at(11, 0, ob.y0 - 27.5, 0)]);

    // The stilt: columns, the stair and lift core, and cars.
    const S = P.stilt;
    const cols: THREE.Matrix4[] = [];
    for (let x = ob.x0 + 0.8; x <= ob.x1 - 0.5; x += (ob.w - 1.6) / 3)
      for (let z = ob.y0 + 0.8; z <= ob.y1 - 0.5; z += (ob.d - 1.6) / 6) cols.push(slab(x - 0.7, z - 0.7, x + 0.7, z + 0.7, 0, S - 0.8));
    B.many(cube, white, cols);
    const core = bounds(o([...P.lift, ...P.stair]));
    const shaft: Pt[] = [[core.x0, core.y0], [core.x1, core.y0], [core.x1, core.y1], [core.x0, core.y1]];
    B.add(prism(shaft, 0, S), grey, true);
    B.place("car", [at(ob.x0 + 9, 0.12, ob.y0 + 14, 0.02), at(ob.x0 + 9, 0.12, ob.y0 + 46, -0.03), at(ob.x1 - 10, 0.12, ob.y1 - 16, Math.PI)]);

    // Each floor: its slab, the flats' walls, windows with sunshades, and balconies.
    const tint: Record<string, THREE.Material> = { A: beige, B: white, C: beige, D: white, E: white };
    const stair = o(P.stair);
    for (let f = 0; f < P.floors; f++) {
      const g = new THREE.Group(), y = S + f * P.storey, h = P.storey - 0.8;
      this.scene.add(g);
      this.floors.push(g);
      into(g, B.add(prism(outline, y - 0.8, 0.8), white, true));
      into(g, B.add(prism(o(P.core), y, h), white, true));
      into(g, B.add(prism(shaft, y - 0.8, P.storey), grey, true));
      // The flats drawn on the floor, for when the floors above are lifted off.
      const lines = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(P.flats.flatMap((t) => segments(o(t.poly)).flatMap(([a, b2]) => [new THREE.Vector3(a[0], y + h + 0.06, a[1]), new THREE.Vector3(b2[0], y + h + 0.06, b2[1])]))), ink);
      g.add(lines);
      B.own.push(lines.geometry);
      for (const t of P.flats) {
        const poly = o(t.poly);
        into(g, B.add(prism(poly, y, h), (tint[t.letter] ?? white), true));
        this.volume(`${f + 1}${t.letter}`, f, poly, y, h);
        this.decks(g, t, o, y, f, { white, timber, metal, cube });
      }
      // Windows on every outside wall but the stair's.
      const panes: THREE.Matrix4[] = [], hoods: THREE.Matrix4[] = [];
      for (const [a, b2] of segments(outline)) {
        const len = Math.hypot(b2[0] - a[0], b2[1] - a[1]);
        const m: Pt = [(a[0] + b2[0]) / 2, (a[1] + b2[1]) / 2];
        if (len < 9 || toEdge(m, stair) < 1) continue;
        const n = Math.floor(len / 11);
        for (let k = 0; k < n; k++) {
          const u = (k + 0.5) / n, half = 2.3 / len;
          const p0: Pt = [a[0] + (b2[0] - a[0]) * (u - half), a[1] + (b2[1] - a[1]) * (u - half)];
          const p1: Pt = [a[0] + (b2[0] - a[0]) * (u + half), a[1] + (b2[1] - a[1]) * (u + half)];
          panes.push(along(p0, p1, mid, y + 2.6, y + 7.2, 0.3, 0.05));
          hoods.push(along(p0, p1, mid, y + 7.5, y + 7.85, 1.6, 0.8).multiply(new THREE.Matrix4().makeScale(1.16, 1, 1)));
        }
      }
      into(g, B.many(cube, glass, panes, false));
      into(g, B.many(cube, white, hoods));
    }
    // The roof: slab, parapet, the lift's head room and a water tank.
    const T = this.height;
    this.scene.add(this.top);
    into(this.top, B.add(prism(outline, T - 0.8, 0.8), white, true));
    into(this.top, B.add(prism(shaft, T, 9), grey, true));
    into(this.top, B.many(cube, white, segments(outline).map(([a, b2]) => along(a, b2, mid, T, T + 3.4, 0.5, -0.25))));
    const tank = new THREE.CylinderGeometry(2.4, 2.4, 4.2, 16).translate((core.x0 + core.x1) / 2, T + 9 + 2.1, (core.y0 + core.y1) / 2);
    into(this.top, B.add(tank, B.std("#2a2a2e", "wall"), true));

    // Trees round the yard.
    const spots: THREE.Matrix4[] = [];
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2 + rand() * 0.3, r = 95 + rand() * 120;
      const x = Math.cos(a) * r * 0.9, z = Math.sin(a) * r * 1.2;
      if (x > ob.x0 - 30 && x < ob.x1 + 30 && z > ob.y0 - 50 && z < ob.y1 + 30) continue;
      spots.push(at(x, -0.3, z, rand() * 6.28, 0.9 + rand() * 0.6, 0.85 + rand() * 0.5, 0.9 + rand() * 0.6));
    }
    for (const x of [ob.x0 - 9, ob.x1 + 9]) for (const z of [ob.y0 + 8, ob.y1 - 6]) spots.push(at(x, -0.3, z, rand() * 6, 0.62, 0.66, 0.62));
    const leaves = leafTexture(rand);
    const lm = B.std("#8fb04f", "leaf", { map: leaves, alphaTest: 0.42, side: THREE.DoubleSide, vertexColors: true, roughness: 0.85 });
    const wm = new THREE.MeshStandardMaterial({ color: "#7d6b58", roughness: 1 });
    const t = tree(rand, this.light ? 54 : 84);
    B.own.push(leaves, wm, t.leaves, t.wood);
    B.many(t.leaves, lm, spots);
    B.many(t.wood, wm, spots);
  }

  /** Balconies and utility decks: a floor, white side frames, and a railing or a timber panel. */
  private decks(g: THREE.Group, t: FlatType, o: (p: Pt[]) => Pt[], y: number, f: number, m: { white: THREE.Material; timber: THREE.Material; metal: THREE.Material; cube: THREE.BoxGeometry }) {
    const B = this.built, outline = o(this.plan.outline);
    const floors: THREE.Matrix4[] = [], frames: THREE.Matrix4[] = [], rails: THREE.Matrix4[] = [], bars: THREE.Matrix4[] = [], panels: THREE.Matrix4[] = [];
    t.decks.forEach((d0, i) => {
      const d = o(d0), b = bounds(d), mid = centroid(d);
      floors.push(slab(b.x0, b.y0, b.x1, b.y1, y - 0.75, y));
      const solid = (f + i + t.letter.charCodeAt(0)) % 3 === 0;
      for (const [a, c] of segments(d)) {
        const m2: Pt = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2];
        if (toEdge(m2, outline) < 0.4) continue;
        const len = Math.hypot(c[0] - a[0], c[1] - a[1]);
        // The two short sides are white frames the height of the storey, the long one is open.
        if (len < Math.max(b.w, b.d) - 0.5) {
          frames.push(along(a, c, mid, y, y + this.plan.storey - 0.8, 0.45, -0.22));
          continue;
        }
        if (solid) {
          panels.push(along(a, c, mid, y, y + 3.3, 0.3, -0.15));
          continue;
        }
        rails.push(along(a, c, mid, y + 3.2, y + 3.4, 0.22, -0.11));
        const n = Math.round(len / 0.55);
        for (let k = 1; k < n; k++) {
          const u = k / n, p: Pt = [a[0] + (c[0] - a[0]) * u, a[1] + (c[1] - a[1]) * u];
          bars.push(at(p[0], y + 1.6, p[1], 0, 0.09, 3.2, 0.09));
        }
      }
    });
    const add = (mat: THREE.Material, list: THREE.Matrix4[]) => {
      const mesh = B.many(m.cube, mat, list);
      if (mesh) g.add(mesh);
    };
    add(m.white, floors);
    add(m.white, frames);
    add(m.timber, panels);
    add(m.metal, rails);
    add(m.metal, bars);
  }

  /** The see-through solid that lights up when a flat is picked. */
  private volume(id: string, floor: number, poly: Pt[], y: number, h: number) {
    const c = centroid(poly);
    const grown = poly.map(([x, z]): Pt => [x + Math.sign(x - c[0]) * 0.35, z + Math.sign(z - c[1]) * 0.35]);
    const mat = new THREE.MeshBasicMaterial({ color: "#d9b56e", transparent: true, opacity: 0, depthWrite: false, toneMapped: false });
    const mesh = new THREE.Mesh(prism(grown, y + 0.05, h + 0.2), mat);
    mesh.renderOrder = 2;
    mesh.visible = false;
    this.scene.add(mesh);
    this.built.own.push(mesh.geometry, mat);
    this.volumes.push({ id, floor, mesh, mat, c, glow: 0 });
  }

  /* ---------- what the page asks for ---------- */

  /** Show one floor, with the floors above lifted off, and light one flat on it. Null shows the whole building. */
  show(floor: number | null, flat: string | null) {
    this.flat = flat;
    if (floor === this.floor) return;
    this.floor = floor;
    this.floors.forEach((g, i) => (g.visible = floor === null || i < floor));
    this.top.visible = floor === null;
    this.moved++;
    if (floor !== null) {
      // Turn to the side the flat is on.
      const v = flat ? this.volumes.find((x) => x.id === flat) : null;
      if (v) this.face(v.c);
    }
  }
  /** Turn the camera round to the side of the building a point is on. */
  face(c: Pt) {
    const want = Math.atan2(c[0], c[1]), now = this.opts.ctl.spin;
    this.opts.ctl.set({ spin: now + Math.atan2(Math.sin(want - now), Math.cos(want - now)) });
  }
  turnTo(flat: string) {
    const v = this.volumes.find((x) => x.id === flat);
    if (v) this.face(v.c);
  }
  /** The flat under a point on the screen, on the floors that can be seen. */
  flatAt(x: number, y: number) {
    const r = this.canvas.getBoundingClientRect();
    const ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1), this.camera);
    const live = this.volumes.filter((v) => this.floor === null || v.floor === this.floor - 1);
    for (const v of live) v.mesh.visible = true;
    const hit = ray.intersectObjects(live.map((v) => v.mesh), false)[0];
    for (const v of live) v.mesh.visible = v.mat.opacity > 0.002;
    return hit ? live.find((v) => v.mesh === hit.object)!.id : null;
  }
  point(id: string | null) {
    if (id === this.hover) return;
    this.hover = id;
    this.ev.onHover?.(id);
  }

  /* ---------- every frame ---------- */

  protected update(dt: number) {
    const c = this.opts.ctl, n = this.now, k = 1 - Math.exp(-dt * 4);
    n.spin += (c.spin - n.spin) * k;
    n.tilt += (c.tilt - n.tilt) * k;
    n.zoom += (c.zoom - n.zoom) * k;
    n.cover += (c.cover - n.cover) * k;
    const lift = this.floor === null ? 0 : 1;
    const targetY = this.floor === null ? this.height * 0.42 : this.plan.stilt + (this.floor - 1) * this.plan.storey;
    n.y += (targetY - n.y) * k;
    n.r += ((this.floor === null ? 215 : 190) - n.r) * k;
    const cam: Pose = pose();
    const polar = Math.min(1.45, 1.36 - n.tilt * 0.8 - lift * 0.5);
    const r = n.r / n.zoom * (this.size.h > this.size.w ? 1.35 : 1);
    cam.p.set(Math.sin(n.spin) * Math.sin(polar) * r, n.y + Math.cos(polar) * r, Math.cos(n.spin) * Math.sin(polar) * r);
    cam.f = 34;
    this.aim(cam, new THREE.Vector3(0, n.y, 0));
    this.view(cam, n.cover);
    for (const v of this.volumes) {
      const want = v.id === this.flat ? 0.5 : v.id === this.hover ? 0.28 : this.floor !== null && v.floor === this.floor - 1 && !this.flat ? 0.14 : 0;
      v.glow += (want - v.glow) * (1 - Math.exp(-dt * 10));
      v.mat.opacity = v.glow * (0.6 + 0.4 * smooth(Math.min(1, v.glow * 2)));
      v.mesh.visible = v.mat.opacity > 0.002;
    }
    this.shine({ hour: c.hour, up: this.plan.up, cam, high: 0.4, haze: 0.45, moved: this.moved });
  }
}
