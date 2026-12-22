import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { brand } from "@/data/brand";
import type { Pt } from "@/data/projects";
import { flat, shrink } from "./build";
import { bounds, centroid, segments } from "./plan";

type Spot = { n: string; label: string; poly: Pt[]; /** Brass is for plots confirmed as open. */ open: boolean };
const INK = new THREE.Color(brand.ink);

/**
 * The outline, tint and number laid over every plot that can be chosen. All plots share three
 * meshes, and each keeps its own strength in the alpha of its corners, so a township costs no
 * more to draw than a street.
 */
export class Marks {
  readonly group = new THREE.Group();
  readonly own: { dispose: () => void }[] = [];
  readonly names: string[];
  /** Strength now, for fill, line and number of each plot. */
  private now: Float32Array;
  private parts: { geo: THREE.BufferGeometry; from: number[] }[] = [];
  private tags: { x: number; z: number; w: number }[];
  private spin = NaN;

  constructor(spots: Spot[], family: string) {
    this.names = spots.map((s) => s.n);
    this.now = new Float32Array(spots.length * 3);
    const tint = (g: THREE.BufferGeometry, c: THREE.Color) => {
      const n = g.getAttribute("position").count, a = new Float32Array(n * 4);
      for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b, 0], i * 4);
      g.setAttribute("color", new THREE.BufferAttribute(a, 4));
      return g;
    };
    const join = (list: THREE.BufferGeometry[], order: number, map?: THREE.Texture) => {
      const from = [0];
      list.forEach((g) => from.push(from.at(-1)! + g.getAttribute("position").count));
      const geo = mergeGeometries(list)!;
      list.forEach((g) => g.dispose());
      const mat = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, fog: false, vertexColors: true, map });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.renderOrder = order;
      mesh.frustumCulled = false;
      this.group.add(mesh);
      this.own.push(geo, mat);
      this.parts.push({ geo, from });
    };
    const brass = { fill: new THREE.Color("#d9b26a"), line: new THREE.Color("#f3dcae") };
    const plain = { fill: new THREE.Color("#e8ecf1"), line: new THREE.Color("#ffffff") };

    join(spots.map((s) => tint(flat(shrink(s.poly, 0.9), 0.8).toNonIndexed(), (s.open ? brass : plain).fill)), 2);
    join(
      spots.map((s) => {
        const strips = segments(shrink(s.poly, 0.9)).map(([a, b]) =>
          new THREE.PlaneGeometry(Math.hypot(b[0] - a[0], b[1] - a[1]) + 0.5, 0.5)
            .rotateX(-Math.PI / 2)
            .rotateY(-Math.atan2(b[1] - a[1], b[0] - a[0]))
            .translate((a[0] + b[0]) / 2, 0.95, (a[1] + b[1]) / 2),
        );
        const g = mergeGeometries(strips)!;
        strips.forEach((x) => x.dispose());
        return tint(g, (s.open ? brass : plain).line);
      }),
      3,
    );

    // Every number is drawn once, on one sheet.
    const small = spots.length > 128;
    const [w, h] = small ? [128, 64] : [256, 128];
    const cols = 2048 / w;
    const cv = document.createElement("canvas");
    cv.width = 2048;
    cv.height = Math.max(h, 2 ** Math.ceil(Math.log2(Math.ceil(spots.length / cols) * h)));
    const g = cv.getContext("2d")!;
    g.font = `600 ${h * 0.78}px ${family}`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillStyle = "#fff";
    this.tags = [];
    const quads = spots.map((s, i) => {
      const x = (i % cols) * w, y = Math.floor(i / cols) * h;
      g.fillText(s.label, x + w / 2, y + h * 0.55, w - 6);
      const b = bounds(s.poly), [cx, cz] = centroid(s.poly);
      this.tags.push({ x: cx, z: cz, w: Math.min(24, Math.min(b.w, b.d) * 1.05) });
      const q = new THREE.PlaneGeometry(1, 1);
      const uv = q.getAttribute("uv");
      for (let k = 0; k < 4; k++) uv.setXY(k, (x + uv.getX(k) * w) / cv.width, 1 - (y + (1 - uv.getY(k)) * h) / cv.height);
      return tint(q, INK);
    });
    const tex = new THREE.CanvasTexture(cv);
    tex.anisotropy = 8;
    this.own.push(tex);
    join(quads, 4, tex);
    this.turn(0);
  }

  /** Keep the numbers upright as the plan is turned. */
  turn(spin: number) {
    if (spin === this.spin) return;
    this.spin = spin;
    const at = this.parts[2].geo.getAttribute("position") as THREE.BufferAttribute;
    const c = Math.cos(spin), s = Math.sin(spin);
    this.tags.forEach(({ x, z, w }, i) => {
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([u, v], k) => {
        const dx = (u * w) / 2, dz = (v * w) / 4;
        at.setXYZ(i * 4 + k, x + dx * c + dz * s, 1.2, z - dx * s + dz * c);
      });
    });
    at.needsUpdate = true;
  }

  /** Ease every plot towards the strength `want` gives for its fill, line and number. */
  ease(k: number, want: (n: string) => readonly [number, number, number]) {
    const dirty = [false, false, false];
    let seen = false;
    this.names.forEach((n, i) => {
      const w = want(n);
      for (let p = 0; p < 3; p++) {
        const j = i * 3 + p, before = this.now[j];
        const next = Math.abs(w[p] - before) < 0.004 ? w[p] : before + (w[p] - before) * k;
        if (next > 0.01) seen = true;
        if (next === before) continue;
        this.now[j] = next;
        dirty[p] = true;
        const { geo, from } = this.parts[p];
        const a = geo.getAttribute("color").array as Float32Array;
        for (let v = from[i]; v < from[i + 1]; v++) a[v * 4 + 3] = next;
      }
    });
    dirty.forEach((d, p) => d && (this.parts[p].geo.getAttribute("color").needsUpdate = true));
    this.group.visible = seen;
  }
}
