import * as THREE from "three";
import { bare } from "@/data/parts";
import type { Layout, Pt } from "@/data/projects";
import { Builder, house, lift, type House } from "./build";
import type { Controls } from "./controls";
import type { Kit } from "./kit";
import { Marks } from "./marks";
import { bounds, grounds, housed, inside, onRoad, places, seat, seeded } from "./plan";
import { Crane, pose, smooth, Stage, UP, type Pose } from "./stage";
import { ease, walkFor, type WalkScript } from "./story";

type Events = {
  onHover?: (n: string | null) => void;
  onLight?: (hour: number, altitude: number) => void;
  onNear?: (n: string | null, on: boolean) => void;
};
type Built = House & { up: number; story: boolean };

/** A layout you can look over, walk through and build on. Plain three.js, no React inside. */
export class Estate extends Stage {
  readonly ctl: Controls;
  protected built: Builder;
  private script: WalkScript;
  private times: number[];
  private marks: Marks | null = null;
  private free: Set<string>;
  private houses = new Map<string, Built>();
  private picked: string | null = null;
  private matches: Set<string> | null = null;
  private hover: string | null = null;
  private near = "";
  private walk = 0;
  private crane = new Crane();
  /** Where the camera is on the story: the scroll's place, with a crane's weight. */
  private st = 0;
  private foot = new THREE.Vector3();
  private bob = 0;
  private box = { w: 1, d: 1 };
  private now: { spin: number; tilt: number; zoom: number; px: number; py: number; hour: number; yaw: number; pitch: number; cover: number };
  private rising = 0;
  /** How far back the view over the plan stands. */
  private off = 1;

  constructor(canvas: HTMLCanvasElement, private layout: Layout, private kit: Kit, private ev: Events, private opts: { ctl: Controls; name: string; light?: boolean; /** Nothing here is for sale any more. */ closed?: boolean }) {
    super(canvas, !!opts.light, 7000 + Math.max(0, bounds(layout.boundary).w - 1000) * 3);
    const c = (this.ctl = opts.ctl);
    this.now = { spin: c.spin, tilt: c.tilt, zoom: c.zoom, px: 0, py: 0, hour: c.hour, yaw: 0, pitch: 0, cover: 0 };
    const b = bounds([...grounds(layout).flat(), ...layout.plots.flatMap((p) => p.poly)]);
    this.radius = Math.hypot(b.w, b.d) / 2;
    this.mid = [b.cx, b.cy];
    this.box = { w: b.w, d: b.d };
    const walk = (this.script = walkFor(layout, opts.closed));
    this.times = walk.shots.map((s) => s.t);
    const words = opts.name.split(" ");
    this.built = new Builder(this.scene, layout, kit, seeded(layout.slug.length * 977), {
      light: this.light,
      radius: this.radius,
      mid: this.mid,
      far: Math.max(2500, this.radius * 3),
      closed: opts.closed,
      sign: [words.slice(0, -1).join(" "), words.at(-1)!],
      ...walk.keep,
    });
    this.built.all();
    const family = getComputedStyle(document.body).fontFamily;
    const free = opts.closed ? [] : layout.plots.filter((p) => p.status === "available" || (p.status === "ask" && !housed(p)));
    this.free = new Set(free.map((p) => p.n));
    if (free.length) {
      this.marks = new Marks(free.map((p) => ({ n: p.n, label: bare(p.n), poly: p.poly, open: p.status === "available" })), family);
      this.scene.add(this.marks.group);
    }
    if (this.free.has(walk.plot)) this.raise(walk.plot, true);
    const s = places[layout.slug].start;
    this.foot.set(s.x, 0, s.z);
  }

  /** Stand a house on an open plot. It comes up a storey at a time. */
  private raise(n: string, story = false) {
    const plot = this.layout.plots.find((p) => p.n === n);
    if (!plot) return;
    const h = house(this.kit, seat(plot, this.layout.up));
    this.scene.add(h.group);
    this.houses.set(n, { ...h, up: 0, story });
  }

  /* ---------- what the page asks for ---------- */

  pick(n: string | null) {
    this.picked = n;
    if (n && this.free.has(n) && !this.houses.has(n)) this.raise(n);
  }
  filter(m: Set<string> | null) {
    this.matches = m;
  }
  point(n: string | null) {
    if (n === this.hover) return;
    this.hover = n;
    this.ev.onHover?.(n);
  }
  /** The plot under a point on the screen. */
  plotAt(x: number, y: number) {
    const r = this.canvas.getBoundingClientRect();
    const ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1), this.camera);
    const hit = ray.ray.intersectPlane(new THREE.Plane(UP, 0), new THREE.Vector3());
    return (hit && this.layout.plots.find((p) => inside([hit.x, hit.z], p.poly))?.n) || null;
  }

  /** Put the walker down: in the street by the gate, or facing a plot. */
  stand(n?: string | null) {
    const plot = n ? this.layout.plots.find((p) => p.n === n) : null;
    const from = places[this.layout.slug].start;
    let yaw = from.yaw;
    this.foot.set(from.x, 0, from.z);
    if (plot) {
      const s = seat(plot, this.layout.up);
      this.foot.set(s.x + Math.sin(s.rot) * 20, 0, s.z + Math.cos(s.rot) * 20);
      yaw = s.rot;
    }
    this.ctl.yaw = this.now.yaw = yaw;
    this.ctl.pitch = this.now.pitch = 0.04;
    this.near = "";
    this.ev.onNear?.(null, false);
  }

  private allowed(to: Pt, from: Pt) {
    const l = this.layout;
    const land = grounds(l), b = bounds([...land.flat(), ...l.roads.flat()]);
    if (to[0] < b.x0 - 20 || to[0] > b.x1 + 20 || to[1] < b.y0 - 20 || to[1] > b.y1 + 20) return false;
    const within = (p: Pt) => land.some((g) => inside(p, g));
    if (within(to) !== within(from) && !onRoad(to, l)) return false;
    const yard = (p: Pt) => l.plots.some((x) => housed(x, this.opts.closed) && inside(p, x.poly));
    return !yard(to) || yard(from);
  }

  /* ---------- every frame ---------- */

  private poseStory(out: Pose) {
    const shots = this.script.shots;
    const key = (k: "pos" | "look", i: number) => ease(this.times, shots.map((s) => s[k][i]), this.st);
    out.p.set(key("pos", 0), key("pos", 1), key("pos", 2));
    out.f = ease(this.times, shots.map((s) => s.fov), this.st);
    // On a phone, open the lens rather than crop the street.
    const tall = this.size.h / this.size.w;
    if (tall > 1) out.f = Math.min(72, out.f * (1 + (tall - 1) * 0.42));
    this.aim(out, new THREE.Vector3(key("look", 0), key("look", 1), key("look", 2)));
    out.q.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-this.now.py * 0.02, -this.now.px * 0.04, 0, "YXZ")));
  }

  private get thin() {
    return Math.max(this.box.w, this.box.d) / Math.min(this.box.w, this.box.d) > 2.4;
  }
  /** Which way the plan is turned. On a phone, a long layout runs up the screen. */
  private get turn() {
    return this.now.spin + (this.thin && this.size.h > this.size.w * 1.2 ? Math.PI / 2 : 0);
  }

  private posePlan(out: Pose) {
    const n = this.now;
    const aspect = (this.size.w - n.cover) / this.size.h;
    const fit = aspect < 1 ? aspect * 1.25 : Math.min(1, aspect * 0.95);
    const polar = 0.06 + n.tilt * 0.98;
    let r = (this.radius * 3.2) / fit;
    // A long narrow layout would be lost in a circle drawn round it, so fit its own outline instead.
    // On a narrow screen every layout is fitted that way.
    const { w, d } = this.box, spin = this.turn;
    if (this.thin || aspect < 1) {
      const c = Math.abs(Math.cos(spin)), s = Math.abs(Math.sin(spin)), lens = Math.tan((15 * Math.PI) / 180);
      const wide = (c * w + s * d) / 2, deep = (s * w + c * d) / 2;
      r = Math.max((wide * 1.1) / (lens * aspect) + deep * Math.sin(polar), (deep * 1.25 * Math.max(0.5, Math.cos(polar))) / lens + deep * Math.sin(polar) * 0.6);
    }
    // A project's own zoom makes room for the panel, which a phone doesn't have beside the plan.
    r /= aspect < 1 ? n.zoom / (this.script.over?.zoom ?? 1) : n.zoom;
    this.off = r;
    out.p.set(this.mid[0] + Math.sin(spin) * Math.sin(polar) * r, Math.cos(polar) * r, this.mid[1] + Math.cos(spin) * Math.sin(polar) * r);
    out.f = 30;
    this.aim(out, new THREE.Vector3(this.mid[0], 0, this.mid[1]));
  }

  private poseWalk(out: Pose) {
    out.p.set(this.foot.x, 5.7 + Math.sin(this.bob) * 0.09, this.foot.z);
    out.q.setFromEuler(new THREE.Euler(this.now.pitch, this.now.yaw, 0, "YXZ"));
    out.f = this.size.h > this.size.w ? 74 : 58;
  }

  private step(dt: number) {
    const c = this.ctl, n = this.now;
    if (!c.walking || (!c.ahead && !c.aside)) return;
    const pace = (c.quick ? 22 : 10.5) * dt;
    const dx = (-Math.sin(n.yaw) * c.ahead + Math.cos(n.yaw) * c.aside) * pace;
    const dz = (-Math.cos(n.yaw) * c.ahead - Math.sin(n.yaw) * c.aside) * pace;
    const from: Pt = [this.foot.x, this.foot.z];
    // Slide along whatever is in the way instead of stopping dead.
    const way = ([[dx, dz], [dx, 0], [0, dz]] as Pt[]).find(([x, z]) => this.allowed([from[0] + x, from[1] + z], from));
    if (way) {
      this.foot.x += way[0];
      this.foot.z += way[1];
    }
    this.bob += dt * (c.quick ? 13 : 8.5);
  }

  protected update(dt: number) {
    const c = this.ctl, n = this.now;
    const k = 1 - Math.exp(-dt * 5), fast = 1 - Math.exp(-dt * 14);
    n.spin += (c.spin - n.spin) * k;
    n.tilt += (c.tilt - n.tilt) * k;
    n.zoom += (c.zoom - n.zoom) * k;
    n.px += (c.px - n.px) * k;
    n.py += (c.py - n.py) * k;
    n.yaw += (c.yaw - n.yaw) * fast;
    n.pitch += (c.pitch - n.pitch) * fast;
    // The scroll drives the clock directly. The slider lets it glide.
    n.hour = c.plan < 1 || Math.abs(c.hour - n.hour) > 12 ? c.hour : n.hour + (c.hour - n.hour) * k;
    this.st = this.crane.follow(c.t, dt);
    this.walk += ((c.walking ? 1 : 0) - this.walk) * (1 - Math.exp(-dt * 3.2));
    if (Math.abs(this.walk - (c.walking ? 1 : 0)) < 0.002) this.walk = c.walking ? 1 : 0;
    n.cover = c.cover * c.plan * (1 - this.walk);
    this.step(dt);

    let cam = pose();
    if (c.plan < 1) this.poseStory(cam);
    if (c.plan > 0) {
      const over = pose();
      this.posePlan(over);
      if (c.plan >= 1) cam = over;
      else {
        // Rise first, then draw back, so the lens never drags through a roof.
        const y = cam.p.y + (over.p.y - cam.p.y) * (1 - (1 - c.plan) ** 2);
        cam.p.lerp(over.p, smooth(c.plan)).setY(y);
        this.aim(cam, cam.look.lerp(over.look, smooth(Math.min(1, c.plan * 1.5))));
        cam.f += (over.f - cam.f) * c.plan;
      }
    }
    if (this.walk > 0) {
      const w = pose();
      this.poseWalk(w);
      cam.p.lerp(w.p, smooth(this.walk));
      cam.q.slerp(w.q, smooth(this.walk));
      cam.f += (w.f - cam.f) * smooth(this.walk);
      // The walk has no point it is looking at, so no depth of field.
      cam.look.copy(cam.p);
    }
    this.view(cam, n.cover);

    const high = c.plan * (1 - this.walk);
    this.paint(dt, high);
    this.ev.onLight?.(n.hour, this.shine({ hour: n.hour, up: this.layout.up, cam, high, haze: (1 - 0.72 * high) * (1 - high * (1 - Math.min(1, 1300 / this.off))), moved: this.rising }));
    if (this.walk > 0.5) this.look();
  }

  /** Which plot the walker is on, or facing. */
  private look() {
    const { x, z } = this.foot;
    const plot = (far: number) => this.layout.plots.find((q) => inside([x - Math.sin(this.now.yaw) * far, z - Math.cos(this.now.yaw) * far], q.poly))?.n;
    const on = plot(0);
    const n = on ?? plot(12) ?? plot(22) ?? plot(32) ?? null;
    const key = `${n}${on ? "+" : ""}`;
    if (key === this.near) return;
    this.near = key;
    this.ev.onNear?.(n, !!on);
  }

  private paint(dt: number, high: number) {
    const k = 1 - Math.exp(-dt * 8);
    this.marks?.turn(this.turn);
    this.marks?.ease(k, (n) => {
      const on = !this.matches || this.matches.has(n);
      const me = this.picked === n, over = this.hover === n;
      const show = this.ctl.marks * (this.houses.get(n)?.story ? 1 : 0.25 + 0.75 * Math.max(high, this.walk * 0.4));
      return [(me ? 0.12 : over ? 0.95 : on ? 0.7 : 0.08) * show * (high > 0.4 ? 1 : 0.35), (on || me ? 1 : 0.2) * show, (me ? 0 : on ? 1 : 0.2) * this.ctl.marks * high];
    });
    for (const [n, h] of this.houses) {
      const want = this.picked === n ? 1 : h.story ? this.ctl.build : 0;
      const before = h.up;
      if (h.story && this.ctl.plan < 0.98) h.up += (want - h.up) * (1 - Math.exp(-dt * 12));
      else h.up += Math.sign(want - h.up) * Math.min(Math.abs(want - h.up), dt / 1.5);
      if (Math.abs(h.up - before) < 1e-4) continue;
      this.rising++;
      lift(h, h.up);
    }
  }

  /* ---------- housekeeping ---------- */

  dispose() {
    super.dispose();
    this.marks?.own.forEach((o) => o.dispose());
  }
}
