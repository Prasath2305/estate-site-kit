import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

const quad = (w: number, h: number) => new THREE.PlaneGeometry(w, h);

/**
 * A round-headed street tree. The crown is leaf sprays facing outward, so light rolls over it like one soft mass.
 * `rain` makes a rain tree instead: a wide, flat umbrella on a short trunk that forks low.
 * `neem` makes a neem: a taller, tighter oval of finer leaves.
 */
export function tree(rand: () => number, cards = 78, kind: "round" | "rain" | "neem" = "round") {
  const rain = kind === "rain", neem = kind === "neem";
  const n = rain ? 8 : neem ? 7 : 6;
  const lobes = Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2 + rand();
    if (rain) {
      const out = i === 0 ? 0 : 6 + rand() * 3.2;
      return new THREE.Vector4(Math.cos(a) * out, 15.5 + (i === 0 ? 1.6 : rand() * 1.6 - out * 0.12), Math.sin(a) * out, 3.6 + rand() * 1.2);
    }
    if (neem) {
      const out = i === 0 ? 0 : 2.4 + rand() * 1.3;
      return new THREE.Vector4(Math.cos(a) * out, 15.5 + (i === 0 ? 5 : rand() * 5.5), Math.sin(a) * out, 3.3 + rand() * 1.1);
    }
    const out = i === 0 ? 0 : 3.4 + rand() * 1.8;
    return new THREE.Vector4(Math.cos(a) * out, 14.5 + (i === 0 ? 4 : rand() * 3.6), Math.sin(a) * out, 3.9 + rand() * 1.5);
  });
  const centre = new THREE.Vector3(0, 13, 0);
  const geos: THREE.BufferGeometry[] = [];
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 0, 1);
  for (let i = 0; i < cards; i++) {
    const l = lobes[i % lobes.length];
    const dir = new THREE.Vector3(rand() - 0.5, (rand() - 0.42) * (rain ? 0.4 : 1), rand() - 0.5).normalize();
    const p = new THREE.Vector3(l.x, l.y, l.z).addScaledVector(dir, l.w * (0.62 + rand() * 0.38));
    const face = dir.clone().add(new THREE.Vector3(rand() - 0.5, rand() - 0.5, rand() - 0.5).multiplyScalar(1.5)).normalize();
    q.setFromUnitVectors(up, face).multiply(new THREE.Quaternion().setFromAxisAngle(up, rand() * 6.28));
    const s = neem ? 3.2 + rand() * 1.8 : 4.6 + rand() * 2.6;
    const g = quad(s, s);
    g.applyMatrix4(m.compose(p, q, new THREE.Vector3(1, 1, 1)));
    const n = p.clone().sub(centre).normalize();
    const shade = 0.5 + 0.5 * Math.min(1, Math.max(0, (p.y - 9.5) / 12)) * (0.8 + rand() * 0.4);
    const normals = g.attributes.normal as THREE.BufferAttribute;
    const col = new Float32Array(12);
    for (let k = 0; k < 4; k++) {
      normals.setXYZ(k, n.x, n.y, n.z);
      col.set([shade * 0.98, shade, shade * 0.9], k * 3);
    }
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    geos.push(g);
  }
  const fork = rain ? 6 : neem ? 9.5 : 8.5;
  const wood = [rain ? new THREE.CylinderGeometry(0.42, 0.72, 8, 7).translate(0, 4, 0) : new THREE.CylinderGeometry(0.26, 0.52, neem ? 13 : 12, 7).translate(0, neem ? 6.5 : 6, 0)];
  for (const l of lobes.slice(1, rain ? 7 : 5)) {
    const to = new THREE.Vector3(l.x * (rain ? 0.8 : 1), l.y - 1, l.z * (rain ? 0.8 : 1)), from = new THREE.Vector3(0, fork, 0);
    const len = to.distanceTo(from);
    const g = new THREE.CylinderGeometry(rain ? 0.12 : 0.1, rain ? 0.34 : 0.24, len, 5).translate(0, len / 2, 0);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.sub(from).normalize())).translate(0, fork, 0);
    wood.push(g);
  }
  return { leaves: mergeGeometries(geos)!, wood: mergeGeometries(wood)! };
}

/** A coconut palm. Each frond is a drooping rib with leaflets hanging off both sides. */
export function palm(rand: () => number) {
  const bend = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.8, 10, 0.2), new THREE.Vector3(2.6, 21, 0.6), new THREE.Vector3(5, 31, 0.8)]);
  const trunk = new THREE.TubeGeometry(bend, 12, 0.48, 7);
  const top = bend.getPoint(1);
  const pos: number[] = [], nor: number[] = [], col: number[] = [];
  const tri = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, s: number) => {
    const n = b.clone().sub(a).cross(c.clone().sub(a)).normalize();
    if (n.y < 0) n.negate();
    n.y += 0.7;
    n.normalize();
    for (const p of [a, b, c]) {
      pos.push(p.x, p.y, p.z);
      nor.push(n.x, n.y, n.z);
      col.push(s * 0.95, s, s * 0.72);
    }
  };
  const fronds = 17;
  for (let f = 0; f < fronds; f++) {
    const a = (f / fronds) * Math.PI * 2 * 2.62 + rand() * 0.5;
    const lift = 0.95 - (f / fronds) * 1.35;
    const len = 11 + rand() * 3;
    const out = new THREE.Vector3(Math.cos(a), 0, Math.sin(a));
    const side = new THREE.Vector3(-out.z, 0, out.x);
    const rib = (t: number) => top.clone().addScaledVector(out, len * t * (1 - 0.22 * t)).add(new THREE.Vector3(0, lift * len * 0.55 * t - 8.2 * t * t, 0));
    const N = 15;
    for (let i = 1; i <= N; i++) {
      const t = i / N;
      const p = rib(t), p2 = rib(Math.min(1, t + 0.05));
      const w = 3.5 * Math.sin(Math.PI * Math.min(1, t * 0.86 + 0.1)) + 0.3;
      const s = 0.55 + 0.45 * rand() - (lift < 0 ? 0.15 : 0);
      for (const k of [-1, 1]) {
        const tip = p.clone().addScaledVector(side, k * w).addScaledVector(out, 1.5).add(new THREE.Vector3(0, -w * 0.5, 0));
        tri(p, p2, tip, s);
      }
    }
  }
  const leaves = new THREE.BufferGeometry();
  leaves.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  leaves.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  leaves.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  return { leaves, wood: trunk };
}

/** A palmyra, the palm of open land in Tamil Nadu: a straight dark trunk under a tight ball of stiff fans. */
export function palmyra(rand: () => number) {
  const H = 34;
  const trunk = new THREE.CylinderGeometry(0.55, 0.85, H, 8, 4).translate(0, H / 2, 0);
  const pos: number[] = [], nor: number[] = [], col: number[] = [];
  const top = new THREE.Vector3(0, H, 0);
  const FANS = 30, LEAFLETS = 13;
  for (let f = 0; f < FANS; f++) {
    const u = (f + 0.5) / FANS;
    const a = f * 2.39996 + rand() * 0.3, up = 1.15 - u * 1.95;
    const out = new THREE.Vector3(Math.cos(a) * Math.cos(up), Math.sin(up), Math.sin(a) * Math.cos(up));
    const side = new THREE.Vector3(-Math.sin(a), 0, Math.cos(a));
    const hub = top.clone().addScaledVector(out, 3.2 + rand() * 1.2);
    const face = side.clone().cross(out).normalize();
    // The lowest fans are last year's, dry and brown.
    const dry = u > 0.82;
    for (let i = 0; i < LEAFLETS; i++) {
      const ray = (k: number) => {
        const t = ((k / LEAFLETS) * 2 - 1) * 1.75;
        return out.clone().multiplyScalar(Math.cos(t)).addScaledVector(side, Math.sin(t));
      };
      const l = 4.1 + rand() * 0.7;
      const mid = hub.clone().addScaledVector(ray(i + 0.5), l).addScaledVector(face, (i % 2 ? 1 : -1) * 0.18).add(new THREE.Vector3(0, -0.35, 0));
      const p1 = hub.clone().addScaledVector(ray(i), l * 0.62), p2 = hub.clone().addScaledVector(ray(i + 1), l * 0.62);
      const n = out.clone().multiplyScalar(0.8).add(new THREE.Vector3(0, 0.6, 0)).normalize();
      const s = (0.5 + 0.35 * rand()) * (0.75 + 0.35 * Math.max(0, Math.sin(up)));
      const c = dry ? [s * 1.05, s * 0.8, s * 0.6] : [s * 0.86, s * 0.95, s * 0.82];
      for (const t of [[hub, p1, mid], [hub, mid, p2]])
        for (const v of t) {
          pos.push(v.x, v.y, v.z);
          nor.push(n.x, n.y, n.z);
          col.push(...c);
        }
    }
  }
  const leaves = new THREE.BufferGeometry();
  leaves.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  leaves.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  leaves.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  return { leaves, wood: trunk };
}

/** A tuft of seven blades, one foot high before scaling. */
export function tuft(rand: () => number) {
  const pos: number[] = [], nor: number[] = [];
  for (let i = 0; i < 7; i++) {
    const a = rand() * 6.28, r = rand() * 0.42, lean = 0.2 + rand() * 0.45, h = 0.55 + rand() * 0.55;
    const x = Math.cos(a) * r, z = Math.sin(a) * r, b = rand() * 6.28;
    const wx = Math.cos(b) * 0.045, wz = Math.sin(b) * 0.045;
    pos.push(x - wx, 0, z - wz, x + wx, 0, z + wz, x + Math.cos(a) * lean, h, z + Math.sin(a) * lean);
    nor.push(0, 1, 0, 0, 1, 0, 0, 1, 0);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  return g;
}

/**
 * A clump of kans grass, the tall grass that flowers white over open land here after the rains.
 * Five stalks, about four feet high before scaling, each with a feathery head. Returns the stalks and the heads apart.
 */
export function kans(rand: () => number) {
  const stalk: number[] = [], head: number[] = [];
  for (let i = 0; i < 5; i++) {
    const a = rand() * 6.28, lean = 0.25 + rand() * 0.45, h = 3.2 + rand() * 1.1, r = rand() * 0.35;
    const x0 = Math.cos(a) * r, z0 = Math.sin(a) * r;
    const top = (f: number): [number, number, number] => [x0 + Math.cos(a) * lean * f * f, h * f, z0 + Math.sin(a) * lean * f * f];
    const [tx, ty, tz] = top(0.62);
    // The stalk: a thin ribbon, turned across the way it leans.
    const wx = -Math.sin(a) * 0.07, wz = Math.cos(a) * 0.07;
    stalk.push(x0 - wx, 0, z0 - wz, x0 + wx, 0, z0 + wz, tx, ty, tz);
    // The head: two crossed diamonds, from where the stalk ends to the tip, nodding outward.
    const [ex, ey, ez] = top(1);
    for (const turn of [0, Math.PI / 2]) {
      const b = a + turn, w = 0.11 + rand() * 0.05;
      const mx = (tx + ex) / 2, my = (ty + ey) / 2, mz = (tz + ez) / 2;
      const sx = Math.cos(b + Math.PI / 2) * w, sz = Math.sin(b + Math.PI / 2) * w;
      head.push(tx, ty, tz, mx + sx, my, mz + sz, ex, ey, ez, tx, ty, tz, ex, ey, ez, mx - sx, my, mz - sz);
    }
  }
  const make = (pos: number[]) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
    return g;
  };
  return { stalk: make(stalk), head: make(head) };
}
