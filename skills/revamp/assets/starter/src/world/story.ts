import type { Layout, LayoutPlot, Pt } from "@/data/projects";
import type { Keep } from "./build";
import { bounds, centroid, grounds, housed, inside, onRoad, places, seat } from "./plan";

export type Shot = { t: number; pos: [number, number, number]; look: [number, number, number]; fov: number };

/** A scroll walk through one project, shot on its own plan. t runs with the scroll. */
export type WalkScript = {
  /** The open plot the walk stops at, and builds on. */
  plot: string;
  end: number;
  shots: Shot[];
  /** Hours on the clock against t. Rise and set come from the day itself, so the light is always right. */
  hours: (rise: number, set: number) => [number, number][];
  keep?: Keep;
  /** How the plan is first seen from above. */
  over?: { spin?: number; tilt?: number; zoom?: number };
};

/** A day that starts at `from` hours after sunrise and reaches dusk on the terrace. */
const day = (from: number, gate = 9.1) => (rise: number, set: number): [number, number][] => [
  [0, rise + from],
  [0.5, rise + from + 0.33],
  [1.05, rise + from + 1.08],
  [2.0, Math.max(gate, rise + from + 1.5)],
  [2.95, Math.max(10.4, rise + from + 2.2)],
  [3.35, Math.max(10.9, rise + from + 2.6)],
  [4.6, set - 0.95],
  [4.85, set - 0.7],
  [5.5, set + 0.1],
  [5.95, set + 0.5],
  [6.2, 24 + rise - 0.35],
  [6.7, 24 + rise + 1.9],
];

/** What each project sets for itself. Anything left out is worked out from its plan by `walkFor`. */
export const walks: Record<string, Partial<WalkScript>> = {
  // "marigold-enclave": { plot: "14", hours: day(1.1), over: { spin: 0.5, zoom: 0.8 } },
};

/* ---------- a walk worked out from the plan ---------- */

/** The way by road from one spot to another, as points a few feet apart. Keeps to the middle of the street. */
export function route(l: Layout, from: Pt, to: Pt): Pt[] {
  const G = 4, b = bounds([from, to]), m = 240;
  const x0 = b.x0 - m, z0 = b.y0 - m, w = Math.ceil((b.w + m * 2) / G), h = Math.ceil((b.d + m * 2) / G);
  const at = (i: number): Pt => [x0 + (i % w) * G, z0 + Math.floor(i / w) * G];
  const near = ([x, z]: Pt) => Math.round((z - z0) / G) * w + Math.round((x - x0) / G);
  const cost = new Map<number, number>();
  const step = (i: number) => {
    let c = cost.get(i);
    if (c === undefined) {
      const [x, z] = at(i);
      c = !onRoad([x, z], l) ? Infinity : 1 + [[9, 0], [-9, 0], [0, 9], [0, -9]].filter(([a, b]) => !onRoad([x + a, z + b], l)).length * 0.9;
      cost.set(i, c);
    }
    return c;
  };
  const start = near(from), goal = near(to);
  const best = new Map([[start, 0]]), back = new Map<number, number>();
  const open: [number, number][] = [[0, start]];
  const [gx, gz] = at(goal);
  while (open.length) {
    let k = 0;
    for (let i = 1; i < open.length; i++) if (open[i][0] < open[k][0]) k = i;
    const [, i] = open.splice(k, 1)[0];
    if (i === goal) break;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const j = i + dx + dz * w;
      if (j < 0 || j >= w * h || (j !== goal && step(j) === Infinity)) continue;
      const g = best.get(i)! + Math.hypot(dx, dz) * (j === goal ? 1 : step(j));
      if (g >= (best.get(j) ?? Infinity)) continue;
      best.set(j, g);
      back.set(j, i);
      const [x, z] = at(j);
      open.push([g + Math.hypot(x - gx, z - gz) / G, j]);
    }
  }
  if (!back.has(goal)) return [];
  const way: Pt[] = [to];
  for (let i = back.get(goal)!; i !== start; i = back.get(i)!) way.unshift(at(i));
  way.unshift(from);
  // Round the corners off, as a person would.
  let path = way;
  for (let n = 0; n < 14; n++) path = path.map((p, i) => (i && i < path.length - 1 ? [(path[i - 1][0] + p[0] * 2 + path[i + 1][0]) / 4, (path[i - 1][1] + p[1] * 2 + path[i + 1][1]) / 4] : p));
  return path;
}

const along = (path: Pt[]) => {
  const run = [0];
  for (let i = 1; i < path.length; i++) run.push(run[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]));
  return {
    length: run.at(-1)!,
    /** How much the way turns, in radians. */
    bend: path.reduce((s, p, i) => {
      if (!i || i > path.length - 2) return s;
      const a = Math.atan2(p[1] - path[i - 1][1], p[0] - path[i - 1][0]), b = Math.atan2(path[i + 1][1] - p[1], path[i + 1][0] - p[0]);
      return s + Math.abs(Math.atan2(Math.sin(b - a), Math.cos(b - a)));
    }, 0),
    at(d: number): Pt {
      const i = Math.max(1, run.findIndex((r) => r >= d));
      if (d >= run.at(-1)!) return path.at(-1)!;
      const u = Math.max(0, (d - run[i - 1]) / (run[i] - run[i - 1] || 1));
      return [path[i - 1][0] + (path[i][0] - path[i - 1][0]) * u, path[i - 1][1] + (path[i][1] - path[i - 1][1]) * u];
    },
  };
};

/** Room in front of a plot, up to 46 feet: how much of it is road, and how far before a house or a wall. */
function room(l: Layout, p: LayoutPlot, closed: boolean) {
  const s = seat(p, l.up), dx = Math.sin(s.rot), dz = Math.cos(s.rot);
  let road = 0, d = 4;
  for (; d < 46; d += 2) {
    const q: Pt = [s.x + dx * d, s.z + dz * d];
    const other = l.plots.find((o) => o !== p && inside(q, o.poly));
    if (onRoad(q, l)) {
      if (road === d - 2 || d === 4) road = d;
    } else if (other ? housed(other, closed) : !grounds(l).some((g) => inside(q, g))) break;
  }
  return { road, all: d === 46 ? d : d - 2 };
}

/** Houses the camera would go through, and when. It only matters while the camera is lower than a roof. */
export function blocked(l: Layout, shots: Shot[], to: string, closed: boolean): [string, number][] {
  const ts = shots.map((s) => s.t), hits = new Map<string, number>();
  const homes = l.plots.filter((p) => housed(p, closed) || p.n === to).map((p) => ({ n: p.n, s: seat(p, l.up) }));
  for (let t = 1; t <= 5.85; t += 0.02) {
    const [x, y, z] = [0, 1, 2].map((i) => ease(ts, shots.map((s) => s.pos[i]), t));
    if (y >= 27) continue;
    for (const { n, s } of homes) {
      // The house on the plot itself only goes up once the walk has reached it.
      if (n === to && t <= 3.5 && !closed) continue;
      const dx = x - s.x, dz = z - s.z;
      const u = dx * Math.cos(s.rot) - dz * Math.sin(s.rot), v = dx * Math.sin(s.rot) + dz * Math.cos(s.rot);
      if (Math.abs(u) < 10.3 * s.scale + 1.5 && v < 1.5 && v > -27 * s.long - 1.5) hits.set(n, t);
    }
  }
  return [...hits];
}

const made = new Map<string, WalkScript>();

/**
 * The walk for a layout: over it, in at the gate, down the street to a plot, up to its terrace and
 * back out. The same camera moves are laid out afresh on every plan.
 */
export function walkFor(l: Layout, closed = false): WalkScript {
  if (made.has(l.slug)) return made.get(l.slug)!;
  const own = walks[l.slug] ?? {};
  const { gates, start } = places[l.slug];
  const gate = gates[0] ?? { x: start.x, z: start.z, rot: start.yaw };
  const ix = -Math.sin(gate.rot), iz = -Math.cos(gate.rot);
  /** Feet in from the gate, and feet to the right of the way in. */
  const g = (a: number, s: number): Pt => [gate.x + ix * a - iz * s, gate.z + iz * a + ix * s];

  const free = l.plots.filter((p) => (closed ? true : p.status === "available" || (p.status === "ask" && p.seen !== "registered" && p.seen !== "booked")));
  const path = (p: LayoutPlot) => {
    const s = seat(p, l.up), fx = Math.sin(s.rot), fz = Math.cos(s.rot);
    if (!onRoad([s.x + fx * 8, s.z + fz * 8], l)) return null;
    const { road, all } = room(l, p, closed);
    const deep = Math.min(40, all - 5);
    const spot = (x: number, z: number): Pt => [s.x + fz * x + fx * z, s.z - fx * x + fz * z];
    // Stop short of the plot, on the side the walk comes from, looking across at it.
    const ways = [1, -1].map((k) => ({ k, end: spot(k * (deep > 34 ? 16 : 26), Math.min(deep, road - 5)) })).filter(({ end }) => onRoad(end, l));
    const tries = ways.map((w) => ({ ...w, line: along(route(l, g(8, 0), w.end)) })).filter((w) => w.line.length > 0);
    return tries.length ? { plot: p, s, deep, spot, ...tries.reduce((a, b) => (b.line.length < a.line.length ? b : a)) } : null;
  };
  const ask = own.plot && l.plots.find((p) => p.n === own.plot);
  // Otherwise a plot of ordinary size, a short walk in, with space in front to see it from.
  const good = (w: NonNullable<ReturnType<typeof path>>) => Math.abs(w.line.length - 210) / 8 + w.line.bend * 9 - Math.min(w.deep, 40) - Math.min(w.s.front, 34);
  const walks_ = own.shots ? [] : (ask ? [ask] : free.filter((p) => Math.hypot(centroid(p.poly)[0] - gate.x, centroid(p.poly)[1] - gate.z) < 420)).map(path).filter((w) => w !== null);
  const film = (way: NonNullable<ReturnType<typeof path>>) => {
    const { line, deep, k, spot } = way;
    const b = bounds(grounds(l).flat());
    const big = Math.min(1.8, Math.max(1, Math.hypot(b.w, b.d) / 418));
    const up = ([x, z]: Pt, y: number): [number, number, number] => [x, y, z];
    const local = (x: number, y: number, z: number) => up(spot(k * x, z), y);
    const far = deep > 34;
    const wide = far ? 46 : 56;
    const face = local(far ? 0.2 : 2, 3.5, -12);
    // Down the street at an even pace, looking ahead, and round to the plot at the end.
    const stops = [2.0, 2.2, 2.4, 2.58, 2.74, 2.86].map((t): Shot => {
      const u = (t - 2.0) / 0.95, d = line.length * u;
      const ahead = line.at(d + 62);
      const turn = Math.max(0, (u - 0.55) / 0.45) ** 1.5;
      const look: Pt = d + 62 > line.length ? [ahead[0] + (face[0] - ahead[0]) * 0.6, ahead[1] + (face[2] - ahead[1]) * 0.6] : ahead;
      return { t, pos: up(line.at(d), 6), look: [look[0] + (face[0] - look[0]) * turn, 6.2 - 2.4 * turn, look[1] + (face[2] - look[1]) * turn], fov: 50 + (wide - 50) * u };
    });
    const shots: Shot[] = [
      { t: 0, pos: up(g(-216 * big, 211 * big), 80 * big), look: up(g(70 * big, -205 * big + 60 * (big - 1)), 0), fov: 38 },
      { t: 0.5, pos: up(g(-160 * big, 155 * big), 46 * big), look: up(g(90, -77), 3), fov: 40 },
      { t: 1.05, pos: up(g(-68, 7), 8.2), look: up(g(20, -11), 9.5), fov: 46 },
      { t: 1.45, pos: up(g(-56, 3), 7.4), look: up(g(34, -6), 8.6), fov: 46 },
      { ...stops[0], look: up(line.at(90), 6.4) },
      ...stops.slice(1),
      ...(far
        ? ([
            { t: 2.95, pos: local(11.7, 7, deep), look: face, fov: 46 },
            { t: 3.35, pos: local(13.7, 7.4, deep + 1), look: local(0.2, 4, -14), fov: 46 },
            { t: 4.2, pos: local(26, 9.5, deep), look: local(1.7, 12, -13.3), fov: 48 },
            { t: 4.6, pos: local(4.7, 7.4, deep - 1), look: local(0.1, 12.2, -11.3), fov: 47 },
            { t: 4.85, pos: local(4.7, 8.4, deep - 3), look: local(0.1, 12.8, -11.3), fov: 47 },
          ] as Shot[])
        : ([
            { t: 2.95, pos: local(26, 6.6, deep), look: face, fov: wide },
            { t: 3.35, pos: local(27, 7, deep), look: local(2, 4, -12), fov: wide },
            { t: 4.2, pos: local(31, 8.6, deep), look: local(1, 11, -10), fov: 58 },
            { t: 4.6, pos: local(21, 7, deep), look: local(0, 11.5, -10), fov: 62 },
            { t: 4.85, pos: local(20, 8.6, deep), look: local(0, 12.2, -10), fov: 62 },
          ] as Shot[])),
      // Straight up first, clear of the roofs, and only then across.
      { t: 4.97, pos: local(far ? 8 : 21, 28, deep - (far ? 4 : 0)), look: local(0, 17, -12), fov: 54 },
      { t: 5.1, pos: local(39.6, 32, 14.7), look: local(-0.3, 22, -15.3), fov: 50 },
      { t: 5.28, pos: local(23.6, 41, -37.3), look: local(-4.3, 24, 28.7), fov: 52 },
      { t: 5.5, pos: local(-5.3, 30.4, -16.3), look: local(1.7, 23, 98.7), fov: 54 },
      { t: 5.85, pos: local(-5.3, 30.6, -13.3), look: local(5.7, 24, 98.7), fov: 54 },
    ];
    const [sx, , sz] = shots.find((s) => s.t === 2.95)!.pos;
    const air = shots.slice(0, 3);
    // The way in by air, and the sight line from the opening shot to the gate.
    const clear = ([x, z]: Pt) => {
      const a = (x - gate.x) * ix + (z - gate.z) * iz, s = -(x - gate.x) * iz + (z - gate.z) * ix;
      return air.some(({ pos }) => Math.hypot(pos[0] - x, pos[2] - z) < 60) || (a < -12 && a > -240 * big && s > -50 && s < 217 * big);
    };
    const keep: Keep = { clear, unlit: [[sx, sz, 14], [...spot(0, 2), 16]] };
    return { plot: way.plot.n, shots, keep };
  };
  // The best plot the camera can reach without going through a house. If none is clear, the best one, and check.mjs says so.
  let best: ReturnType<typeof film> | undefined;
  for (const way of walks_.sort((a, b) => good(a) - good(b)).slice(0, 24)) {
    const f = film(way);
    best ??= f;
    if (blocked(l, f.shots, f.plot, closed).length) continue;
    best = f;
    break;
  }
  const plot = own.plot ?? best?.plot ?? free[0]?.n ?? l.plots[0].n;
  const shots = own.shots ?? best?.shots;
  if (!shots) throw new Error(`No way by road to any plot in ${l.slug}`);
  const script: WalkScript = { end: 7, hours: day(0.42), keep: best?.keep, ...own, plot, shots };
  made.set(l.slug, script);
  return script;
}

/** Smooth interpolation that never overshoots, and stands still between equal keys. */
export function ease(xs: number[], ys: number[], x: number) {
  const n = xs.length;
  if (x <= xs[0]) return ys[0];
  if (x >= xs[n - 1]) return ys[n - 1];
  let i = 0;
  while (x > xs[i + 1]) i++;
  const slope = (k: number) => (ys[k + 1] - ys[k]) / (xs[k + 1] - xs[k]);
  const tangent = (k: number) => {
    if (k === 0 || k === n - 1) return 0;
    const a = slope(k - 1), b = slope(k);
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  };
  const h = xs[i + 1] - xs[i], u = (x - xs[i]) / h;
  const u2 = u * u, u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * ys[i] + (u3 - 2 * u2 + u) * h * tangent(i) + (-2 * u3 + 3 * u2) * ys[i + 1] + (u3 - u2) * h * tangent(i + 1);
}
