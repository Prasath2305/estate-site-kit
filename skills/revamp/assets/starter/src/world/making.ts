import * as THREE from "three";
import { lanterns, NAME_Z, roadX, STOP_Z } from "@/data/corridor";
import { stops, type Pt } from "@/data/projects";
import { Air } from "./air";
import { at, Builder, flat, house, lift, type House, type Rand } from "./build";
import type { Kit } from "./kit";
import { shared, weather } from "./materials";
import { centroid, inside, onRoad, seat, seeded, segments, toEdge } from "./plan";
import { kans, tuft } from "./planting";
import { Road } from "./road";
import { clamp, Crane, pose, smooth, Stage, type Pose } from "./stage";
import { ease } from "./story";
import { HALF, HERO, street, tank } from "./street";
import { FILM, film } from "./film";

type Events = {
  /** Where each lantern and then each stop is on the canvas, as x and y in pairs, with how visible the road is. */
  onPlace?: (xy: Float32Array, show: number) => void;
};
export type MakingControls = {
  t: number;
  px: number;
  py: number;
  /** The project being pointed at. */
  picked: string | null;
  /** Cards along the bottom and words at the top, so the road sits lower on a wide screen. */
  cards: boolean;
};

/** Brings the parts of an instanced mesh up out of the ground, each in its own time. */
class Growth {
  private from: Float32Array;
  private at: number[];
  constructor(private mesh: THREE.InstancedMesh, private whole = false) {
    this.from = new Float32Array(mesh.instanceMatrix.array);
    this.at = Array<number>(mesh.count).fill(1);
  }
  /** Returns true if anything moved. `size` gives each part's height, from 0 to 1, by where it stands. */
  run(size: (x: number, z: number) => number) {
    const to = this.mesh.instanceMatrix.array, from = this.from;
    let moved = false, any = false;
    for (let i = 0; i < this.at.length; i++) {
      const o = i * 16;
      const e = size(from[o + 12], from[o + 14]);
      any ||= e > 0.002;
      if (Math.abs(e - this.at[i]) < 5e-4) continue;
      this.at[i] = e;
      moved = true;
      for (let k = 0; k < 4; k++) {
        // At nothing at all it has no width either, or a flat shadow of it stays on the ground.
        const wide = k === 3 ? 1 : this.whole ? e : e > 0.002 ? 1 : 0;
        to[o + k * 4] = from[o + k * 4] * wide;
        to[o + k * 4 + 1] = from[o + k * 4 + 1] * e;
        to[o + k * 4 + 2] = from[o + k * 4 + 2] * wide;
      }
    }
    if (moved) this.mesh.instanceMatrix.needsUpdate = true;
    this.mesh.visible = any;
    return moved;
  }
}

/** Street trees, one to a front garden on either side of the main road. */
const verge = street.plots.filter((p) => /^[ns]\d/.test(p.n)).map((p, i): [number, number, number] => [p.poly[0][0] + 4.5, p.n[0] === "n" ? -18.6 : 18.6, 0.5 + (i % 3) * 0.06]);

/** From 0 to 1 between a and b, reaching the far end of the street `lag` later than the near one. */
const sweep = (t: number, a: number, b: number, x: number, lag = 0.72) => {
  const far = clamp((x + HALF.x) / (2 * HALF.x)) * lag;
  return smooth(clamp(((t - a) / (b - a) - far) / (1 - lag)));
};

/** The home page: open land, a layout, a house, a neighbourhood, and the road that every project is on. */
export class Making extends Stage {
  protected built: Builder;
  private road: Road;
  private hero: House;
  private up = -1;
  private moved = 0;
  private grow: Record<string, Growth[]> = {};
  private laid: { mesh: THREE.Mesh; along: "x" | "z"; from: number; to: number }[] = [];
  private paving: { mesh: THREE.Mesh; c: Pt }[] = [];
  private when: { poly: Pt[]; at: number }[];
  private owner = new Map<number, { poly: Pt[]; at: number } | null>();
  private now = { px: 0, py: 0 };
  private flight = { to: null as string | null, u: 0 };
  private crane = new Crane();
  private xy = new Float32Array((lanterns.length + stops.length) * 2);
  private shown = false;
  private air: Air;

  constructor(canvas: HTMLCanvasElement, kit: Kit, readonly ctl: MakingControls, private ev: Events, light: boolean) {
    super(canvas, light, 16000);
    this.radius = Math.hypot(HALF.x, HALF.z);
    const rand = seeded(4021);
    const path = film(false).slice(0, 5).map((s) => s.pos);
    const b = (this.built = new Builder(this.scene, street, kit, rand, {
      light,
      radius: this.radius,
      mid: this.mid,
      far: 8500,
      ground: "#98935a",
      palmyras: true,
      clear: ([x, z]) =>
        path.some((p) => Math.hypot(p[0] - x, p[2] - z) < 70) ||
        (x < -HALF.x && x > -560 && Math.abs(z) < 150) ||
        inside([x, z], tank) || toEdge([x, z], tank) < 26 ||
        Math.abs(x - roadX(z)) < 70,
      // Palmyras stand along the bund, and a few by the path in.
      palms: [[-176, 196, 1], [-128, 366, 2], [-40, 378, 4], [214, 176, 5], [262, 172, 1], [300, 190, 3], [330, 268, 2], [40, 384, 0], [120, 392, 5], [-246, 214, 4], [-262, 240, 2], [-236, -118, 5], [-252, -142, 3], [240, -170, 0], [282, -60, 2], [330, 40, 4]],
      unlit: [[-30, -15, 14]],
      trees: verge,
    }));
    b.all();
    this.extra(rand);
    this.hero = house(kit, seat(street.plots.find((p) => p.n === HERO)!, street.up));
    this.scene.add(this.hero.group);
    this.road = new Road(b, rand, light);
    // The flock crosses in front of the opening shot and the street at dusk.
    this.air = new Air([new THREE.Vector3(-60, 80, 600), new THREE.Vector3(80, 105, -600)], 36, light);
    this.scene.add(this.air.group);
    this.scene.add(this.road.group);

    for (const [name, meshes] of b.layers) {
      const many = meshes.filter((m) => m instanceof THREE.InstancedMesh);
      if (many.length) this.grow[name] = many.map((m) => new Growth(m, ["tree", "bloom", "family", "car", "contact"].includes(name)));
    }
    b.layers.get("lawn")!.forEach((m) => (m.visible = false));
    b.layers.get("gate")!.filter((m) => !(m instanceof THREE.InstancedMesh)).forEach((m) => (m.visible = false));

    // Roads roll out from the gate. The public road comes first, and the cross street last.
    const [main, north, south, cross, approach] = b.layers.get("road")!;
    this.laid = [
      { mesh: approach, along: "z", from: -900, to: 0 },
      { mesh: main, along: "x", from: -206, to: 0 },
      { mesh: north, along: "x", from: -186, to: 0 },
      { mesh: south, along: "x", from: -186, to: 0 },
      { mesh: cross, along: "z", from: 0, to: 0 },
    ];
    const sold = street.plots.filter((p) => p.status === "sold");
    this.paving = b.layers.get("paving")!.map((mesh, i) => ({ mesh, c: centroid(sold[i].poly) }));
    const order = seeded(77);
    this.when = sold.map((p) => ({ poly: p.poly, at: order() }));
  }

  /** What this scene has that a project layout doesn't. */
  private extra(rand: Rand) {
    const b = this.built;
    const box = new THREE.BoxGeometry(1, 1, 1);
    b.own.push(box);

    // Bare earth, scraped level as the grass is cleared.
    this.earth = b.as("earth").add(flat(street.boundary, 0.02), b.std("#a9875f", "soil"));
    b.add(flat([[-228, -1500], [-204, -1500], [-204, 1500], [-228, 1500]], -0.12), b.std("#a58a63", "soil"));

    b.as("park").add(flat(street.green[0], 0.06), b.std("#7f9a48", "grass"));

    const water = weather(new THREE.MeshStandardMaterial({ color: "#59605a", roughness: 0.1, metalness: 0.2, envMapIntensity: 1.2 }), "water");
    b.own.push(water);
    b.as("tank").add(flat(tank, -0.2), water);

    const blades: THREE.Matrix4[] = [];
    const want = this.light ? 6500 : 20000;
    for (let i = 0; i < want * 2 && blades.length < want; i++) {
      // Thickest where the camera starts.
      const p: Pt = [-470 + Math.pow(rand(), 1.5) * 760, (rand() - 0.5) * 420];
      if (onRoad(p, { ...street, roads: [] }) || inside(p, tank)) continue;
      const s = 1.1 + rand() * 1.5;
      blades.push(at(p[0], -0.35, p[1], rand() * 6.28, s * 1.3, s, s * 1.3));
    }
    const g = tuft(rand);
    b.own.push(g);
    b.as("wild").many(g, b.std("#bba864", "wild", { side: THREE.DoubleSide }), blades, false);

    // Kans grass in flower among the tufts, with its own random numbers so nothing else moves.
    const pick = seeded(4111), clumps: THREE.Matrix4[] = [], v = new THREE.Vector3();
    for (const m of blades) {
      v.setFromMatrixPosition(m);
      // It grows in drifts, thick in places and missing in others.
      const drift = Math.sin(v.x / 47 + 1.3) * Math.sin(v.z / 38 + 0.4);
      if (drift < 0.35 || pick() > (this.light ? 0.06 : 0.1) * drift) continue;
      const s = 0.8 + pick() * 0.5;
      clumps.push(at(v.x + (pick() - 0.5) * 0.8, -0.3, v.z + (pick() - 0.5) * 0.8, pick() * 6.28, s, s * (0.85 + pick() * 0.4), s));
    }
    const k = kans(pick);
    b.own.push(k.stalk, k.head);
    b.many(k.stalk, b.std("#9c8552", "wild", { side: THREE.DoubleSide }), clumps, false);
    b.many(k.head, b.std("#ddd6c6", "wild", { side: THREE.DoubleSide, roughness: 1 }), clumps, false);

    // String lines from stone to stone, round every plot.
    const lines: THREE.Matrix4[] = [], stones: THREE.Matrix4[] = [], seen = new Set<string>(), spots = new Set<string>();
    for (const { poly } of street.plots)
      for (const [p, q] of segments(poly)) {
        const mx = (p[0] + q[0]) / 2, mz = (p[1] + q[1]) / 2, key = `${mx.toFixed(0)},${mz.toFixed(0)}`;
        if (!spots.has(`${p[0].toFixed(0)},${p[1].toFixed(0)}`)) {
          spots.add(`${p[0].toFixed(0)},${p[1].toFixed(0)}`);
          stones.push(at(p[0], 0, p[1], 0, 0.95, 0.95, 0.95));
        }
        if (seen.has(key)) continue;
        seen.add(key);
        lines.push(at(mx, 1.7, mz, -Math.atan2(q[1] - p[1], q[0] - p[0]), Math.hypot(q[0] - p[0], q[1] - p[1]), 0.1, 0.1));
      }
    const string = new THREE.MeshStandardMaterial({ color: "#fff3d6", roughness: 1, emissive: "#8a7448", emissiveIntensity: 0.5 });
    b.own.push(string);
    b.as("string").many(box, string, lines, false);
    b.as("survey").place("stone", stones);

    // Ranging rods, banded red and white.
    const rod = new THREE.CylinderGeometry(0.11, 0.11, 8, 6, 8).toNonIndexed().translate(0, 4, 0);
    const paint = new Float32Array(rod.attributes.position.count * 3);
    for (let i = 0; i < paint.length / 3; i += 3) {
      const y = (rod.attributes.position.getY(i) + rod.attributes.position.getY(i + 1) + rod.attributes.position.getY(i + 2)) / 3;
      for (let k = 0; k < 3; k++) paint.set(Math.floor(y) % 2 ? [0.95, 0.93, 0.9] : [0.75, 0.12, 0.12], (i + k) * 3);
    }
    rod.setAttribute("color", new THREE.BufferAttribute(paint, 3));
    const rm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 });
    b.own.push(rod, rm);
    b.as("string").many(rod, rm, [[-186, -15], [-186, 15], [-82, 15], [-47.7, -15], [56, -15], [56, 15], [186, -15], [186, 15], [-186, -103], [-186, 103], [-186, 59], [-186, -59]].map(([x, z]) => at(x, 0, z, 0, 1, 1, 1)));

    // Storm water drains down both sides, under cover slabs.
    const slab = b.std("#a5a29a", "paving");
    b.as("drain").many(box, slab, b.edges.map((e) => at(e.x - e.nx * 1.1, 0.16, e.z - e.nz * 1.1, e.rot, e.len - 0.14, 0.14, 1.7)), false);

    b.as("family").place("family", [at(-64, 0.12, 5, -Math.PI / 2 - 0.25)]);
    // A child cycling home down the far side of the street. It moves, so it casts no shadow,
    // or every shadow would be drawn again on every frame it moves.
    b.as("cycle").place("cycle", [at(40, 0.12, -5, -Math.PI / 2)]);
    this.cycle = (b.layers.get("cycle") ?? []) as THREE.InstancedMesh[];
    this.family = (b.layers.get("family") ?? []) as THREE.InstancedMesh[];
    // And the milk van on its round along the earth path at sunrise.
    b.as("van").place("van", [at(-211, 0.1, -170, 0)]);
    this.van = (b.layers.get("van") ?? []) as THREE.InstancedMesh[];
    for (const m of [...this.cycle, ...this.van]) m.castShadow = false;
  }
  private cycle: THREE.InstancedMesh[] = [];
  private van: THREE.InstancedMesh[] = [];
  private family: THREE.InstancedMesh[] = [];
  private strolled = -1;
  private earth!: THREE.Mesh;

  /** How far along the house on a plot is. Houses are anchored on their front edge, so that counts as in. */
  private lot(t: number, x: number, z: number) {
    // Which plot a point is on never changes, and finding it every frame for every part cost frames.
    const key = x * 100003 + z;
    let p = this.owner.get(key);
    if (p === undefined) this.owner.set(key, (p = this.when.find((w) => inside([x, z], w.poly) || toEdge([x, z], w.poly) < 0.4) ?? null));
    return p ? smooth(clamp((t - 3.2 - p.at * 0.5) / 0.3)) : 0;
  }

  private stageSet(t: number) {
    const run = (name: string, size: (x: number, z: number) => number) => {
      for (const g of this.grow[name] ?? []) if (g.run(size)) this.moved++;
    };
    const strung = (x: number) => sweep(t, 0.3, 0.95, x) * (1 - sweep(t, 1.2, 1.6, x));
    run("string", strung);
    run("survey", (x, z) => sweep(t, 0.25, 0.9, x) * (1 - this.lot(t, x + 0.5, z + Math.sign(z) * 0.5)));

    const front = clamp((t - 1.0) / 0.5);
    shared.uClear.value.set(-HALF.x - 14 + front * (2 * HALF.x + 40), -HALF.x - 16, HALF.x, HALF.z);
    const reach = [smooth(clamp((t - 0.95) / 0.3)), front, clamp((t - 1.1) / 0.5), clamp((t - 1.1) / 0.5), smooth(clamp((t - 1.38) / 0.24))];
    const lay = (mesh: THREE.Mesh, along: "x" | "z", from: number, e: number) => {
      mesh.visible = e > 0.001;
      mesh.scale[along] = Math.max(e, 0.001);
      mesh.position[along] = from * (1 - e);
    };
    lay(this.earth, "x", -HALF.x, front);
    this.laid.forEach((l, i) => lay(l.mesh, l.along, l.from, reach[i]));
    run("drain", (x) => sweep(t, 1.2, 1.75, x));
    run("kerb", (x) => sweep(t, 1.28, 1.85, x));
    run("wall", (x) => sweep(t, 1.4, 1.95, x));
    const gate = smooth(clamp((t - 1.4) / 0.35));
    run("gate", () => gate);
    this.built.layers.get("gate")!.forEach((m) => {
      if (!(m instanceof THREE.InstancedMesh)) m.visible = gate > 0.98;
    });
    run("lamp", (x) => sweep(t, 1.6, 2.1, x));
    this.built.lit = clamp((t - 2.1) / 0.4);
    const green = smooth(clamp((t - 2.06) / 0.3));
    run("grass", () => green);
    lay(this.built.layers.get("park")![0] as THREE.Mesh, "x", street.green[0][0][0], green);

    const up = clamp((t - 2.3) / 0.75);
    if (up !== this.up) {
      this.up = up;
      this.moved++;
      lift(this.hero, up);
    }
    for (const n of ["house", "yard", "car", "contact"]) run(n, (x, z) => this.lot(t, x, z));
    for (const { mesh, c } of this.paving) {
      const e = this.lot(t, ...c);
      mesh.visible = e > 0.002;
      mesh.scale.set(e, 1, e);
      mesh.position.set(c[0] * (1 - e), 0, c[1] * (1 - e));
    }
    const young = smooth(clamp((t - 1.85) / 0.4)) * 0.2 + smooth(clamp((t - 3.1) / 0.9)) * 0.8;
    run("tree", (x, z) => (Math.abs(x) < HALF.x + 24 && Math.abs(z) < HALF.z + 24 ? young : 1));
    run("bloom", () => smooth(clamp((t - 3.1) / 0.9)));
    // The family strolls toward the gate while the street fills. Houses are still rising then, so shadows are being drawn anyway.
    const stroll = smooth(clamp((t - 3.15) / 0.75)), f = at(-40 - 30 * stroll, 0.12, 5, -Math.PI / 2 - 0.12);
    if (stroll !== this.strolled) {
      this.strolled = stroll;
      this.moved++;
    }
    for (const c of this.family) {
      c.visible = t > 3.15 && t < 5;
      c.setMatrixAt(0, f);
      c.instanceMatrix.needsUpdate = true;
    }
    const round = clamp(t / 1.2), v = at(-211, 0.1, -175 + 350 * round, 0);
    for (const c of this.van) {
      c.visible = t < 1.25;
      c.setMatrixAt(0, v);
      c.instanceMatrix.needsUpdate = true;
    }
    const ride = clamp((t - 3.3) / 0.8), m = at(40 - 170 * ride, 0.12, -5 + Math.sin(ride * 7) * 0.25, -Math.PI / 2);
    for (const c of this.cycle) {
      c.visible = t > 3.25 && t < 4.15;
      c.setMatrixAt(0, m);
      c.instanceMatrix.needsUpdate = true;
    }
  }

  /** Fly to a project's lantern. Resolves once it fills the view. */
  fly(slug: string) {
    this.flight = { to: slug, u: 0 };
    return new Promise<void>((done) => setTimeout(done, 1050));
  }
  land() {
    this.flight = { to: null, u: 0 };
  }
  /** The project whose lantern is nearest a point on the canvas. */
  lanternAt(x: number, y: number, within = 34) {
    let best: string | null = null, far = within;
    lanterns.forEach((l, i) => {
      const d = Math.hypot(this.xy[i * 2] - x, this.xy[i * 2 + 1] - y);
      if (d < far) [best, far] = [l.p.slug, d];
    });
    return best as string | null;
  }

  private shoot(t: number): Pose {
    const tall = this.size.h > this.size.w;
    const shots = film(tall);
    const ts = shots.map((s) => s.t);
    const key = (f: (s: (typeof shots)[number]) => number) => ease(ts, shots.map(f), t);
    const cam = pose();
    cam.p.set(key((s) => s.pos[0]), key((s) => s.pos[1]), key((s) => s.pos[2]));
    cam.f = key((s) => s.fov);
    // Short wide windows and tall ones both see a little more, rather than crop the subject.
    const ratio = this.size.h / this.size.w;
    if (tall && t < 4.4) cam.f = Math.min(72, cam.f * (1 + (ratio - 1) * 0.42));
    // However wide the window, the road runs from one side of it to the other.
    if (!tall) cam.f += ((2 * Math.atan(0.679 / Math.max(1 / ratio, 1)) * 180) / Math.PI - cam.f) * clamp((t - 4.4) / 0.6);
    const free = 1 - clamp((t - 4.4) / 0.5) * 0.6;
    cam.q.setFromEuler(new THREE.Euler(key((s) => s.pitch) + (this.ctl.cards && !tall ? 0.085 * clamp((t - 4.4) / 0.5) : 0) - this.now.py * 0.02 * free, key((s) => s.yaw) - this.now.px * 0.035 * free, 0, "YXZ"));
    return cam;
  }

  protected update(dt: number) {
    const { ctl, now } = this;
    const k = 1 - Math.exp(-dt * 5);
    now.px += (ctl.px - now.px) * k;
    now.py += (ctl.py - now.py) * k;
    const t = clamp(this.crane.follow(ctl.t, dt), 0, FILM.end);
    this.stageSet(t);

    const cam = this.shoot(t);
    const to = lanterns.find((l) => l.p.slug === this.flight.to);
    if (to) {
      this.flight.u = Math.min(1, this.flight.u + dt / 1.1);
      const u = this.flight.u ** 3;
      const goal = new THREE.Vector3(to.x, to.y, to.z);
      const near = goal.clone().addScaledVector(goal.clone().sub(cam.p).normalize(), -190);
      const q = pose();
      q.p.copy(cam.p);
      this.aim(q, goal);
      cam.q.slerp(q.q, smooth(clamp(this.flight.u * 1.6)));
      cam.p.lerp(near, u);
    }
    this.view(cam);

    const show = smooth(clamp((t - 4.45) / 0.45));
    const px = this.gl.domElement.height / (2 * Math.tan((cam.f * Math.PI) / 360));
    this.road.update(dt, show, px, this.flight.to ?? ctl.picked);
    const high = clamp((cam.p.y - 40) / 400);
    this.shine({ hour: FILM.hour(this.day, t), up: street.up, cam, high: 0, haze: 1 - 0.84 * high, moved: this.moved });
    // From high up the ridge would hang in the haze by itself.
    if (this.built.hills) this.built.hills.opacity = 1 - high;
    // Mist lies on the open land until the layout goes in. Birds keep to the day and the street.
    this.air.update(dt, 1 - smooth(clamp((t - 0.7) / 0.9)), 1 - smooth(clamp((t - 4.1) / 0.3)), (this.scene.fog as THREE.FogExp2).color, cam.p);
    this.place(clamp((t - 4.82) / 0.2));
  }

  private place(show: number) {
    if (!show && !this.shown) return;
    this.shown = show > 0;
    const v = new THREE.Vector3(), { w, h } = this.size;
    const put = (i: number, x: number, y: number, z: number) => {
      v.set(x, y, z).project(this.camera);
      this.xy[i * 2] = ((v.x + 1) / 2) * w;
      this.xy[i * 2 + 1] = ((1 - v.y) / 2) * h;
    };
    lanterns.forEach((l, i) => put(i, l.x, l.y, l.z));
    stops.forEach((s, i) => put(lanterns.length + i, roadX(STOP_Z[s] + (NAME_Z[s] ?? 0)) - 60, 0, STOP_Z[s] + (NAME_Z[s] ?? 0)));
    this.ev.onPlace?.(this.xy, this.flight.to ? 0 : show);
  }

  dispose() {
    super.dispose();
    this.air.dispose();
  }
}
