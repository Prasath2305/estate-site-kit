import type { Layout, LayoutPlot, Pt } from "@/data/projects";

/* Units are feet, taken from the approved layout plans. +x is right and +z is down on the plan. */

export const centroid = (poly: Pt[]): Pt => {
  let a = 0, x = 0, y = 0;
  poly.forEach(([x0, y0], i) => {
    const [x1, y1] = poly[(i + 1) % poly.length];
    const c = x0 * y1 - x1 * y0;
    a += c;
    x += (x0 + x1) * c;
    y += (y0 + y1) * c;
  });
  return [x / (3 * a), y / (3 * a)];
};

export const inside = ([x, y]: Pt, poly: Pt[]) => {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
};

export const bounds = (pts: Pt[]) => {
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  return { x0, x1, y0, y1, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, w: x1 - x0, d: y1 - y0 };
};

export const segments = (poly: Pt[]) => poly.map((p, i) => [p, poly[(i + 1) % poly.length]] as const);

/** Distance from a point to the edge of a polygon. */
export const toEdge = ([x, y]: Pt, poly: Pt[]) =>
  Math.min(
    ...segments(poly).map(([[ax, ay], [bx, by]]) => {
      const dx = bx - ax, dy = by - ay;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
      return Math.hypot(x - ax - dx * t, y - ay - dy * t);
    }),
  );

/** Which way a house turns so its front looks at the road it faces. */
export const turn = (facing: string, up: string) => {
  const dirs = ["North", "East", "South", "West"];
  const k = (dirs.indexOf(facing.split("-")[0]) - dirs.indexOf(up) + 4) % 4;
  return [Math.PI, Math.PI / 2, 0, -Math.PI / 2][k];
};

export const area = (poly: Pt[]) => Math.abs(segments(poly).reduce((s, [[a, b], [c, d]]) => s + a * d - c * b, 0)) / 2;

/** The plan and the company's size list disagree by more than tracing could explain. */
export const doubtful = (p: LayoutPlot) => Math.abs(area(p.poly) - p.size) / p.size > 0.14;

/** Every piece of land in a layout. */
export const grounds = (l: Layout) => [l.boundary, ...(l.also ?? [])];

/** Whether a plot is drawn with a house. Where a project has closed, all of them are. */
export const housed = (p: LayoutPlot, closed = false) => closed || p.status === "sold" || p.seen === "registered";

/**
 * Where a house stands on its plot: the middle of the front edge, its turn, and the room it has.
 * The front is the edge nearest to the side the plot faces, so houses follow a road that runs at a slant.
 */
export function seat(plot: LayoutPlot, up: string) {
  const want = turn(plot.facing, up);
  const mid = centroid(plot.poly);
  let rot = want, best = 0;
  for (const [a, b] of segments(plot.poly)) {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    let nx = (b[1] - a[1]) / len, nz = -(b[0] - a[0]) / len;
    if ((mid[0] - a[0]) * nx + (mid[1] - a[1]) * nz > 0) [nx, nz] = [-nx, -nz];
    const off = Math.atan2(nx, nz) - want;
    const apart = Math.atan2(Math.sin(off), Math.cos(off));
    if (Math.abs(apart) < 0.7 && len * Math.cos(apart) > best) {
      best = len * Math.cos(apart);
      rot = want + (Math.abs(apart) < 0.01 ? 0 : apart);
    }
  }
  const dx = Math.sin(rot), dz = Math.cos(rot);
  const across = plot.poly.map(([x, z]) => x * dz - z * dx), out = plot.poly.map(([x, z]) => x * dx + z * dz);
  const u0 = Math.min(...across), u1 = Math.max(...across), v0 = Math.min(...out), v1 = Math.max(...out);
  // On a plot that isn't square, keep to the part that is full width and full depth.
  const full = Math.min(1, (area(plot.poly) / ((u1 - u0) * (v1 - v0))) * 1.03);
  const front = (u1 - u0) * full, deep = (v1 - v0) * full;
  const u = full > 0.97 ? (u0 + u1) / 2 : mid[0] * dz - mid[1] * dx;
  const fit = (k: number) => (front * k) / 20.6;
  return { x: u * dz + v1 * dx, z: -u * dx + v1 * dz, rot, front, deep, scale: Math.min(1.35, Math.max(Math.min(0.84, fit(0.92)), fit(0.78))), long: Math.min(1.12, (deep - 1) / 27) };
}

export const seeded = (seed: number) => {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

/** Things the plans don't draw: the public road each layout hangs off, and where its gate stands. */
export type Gate = { x: number; z: number; rot: number; /** Which model stands here. "gate" is ours, the rest follow photographs. */ model?: string };
export type Place = {
  /** The first is the one visitors arrive at. A layout on open streets has none. */
  gates: Gate[];
  /** A name board by the road. */
  board?: { x: number; z: number; rot: number };
  approach: Pt[];
  /** Other public roads beside the land. */
  others?: Pt[][];
  start: { x: number; z: number; yaw: number };
};
export const places: Record<string, Place> = {
  // DEMO. Each traced layout gets an entry like this one.
  "sample-gardens": {
    gates: [{ x: -130, z: 0, rot: -Math.PI / 2 }],
    approach: [[-172, -1500], [-148, -1500], [-148, 1500], [-172, 1500]],
    start: { x: -102, z: 0, yaw: -Math.PI / 2 },
  },
  // The made-up street on the home page, from street.ts.
  "example-street": {
    gates: [{ x: -188, z: 0, rot: -Math.PI / 2 }],
    approach: [[-228, -1500], [-204, -1500], [-204, 1500], [-228, 1500]],
    start: { x: -160, z: 0, yaw: -Math.PI / 2 },
  },
};

/** The models a place needs on top of the usual ones: its gate and its name board. */
export const furniture = (slug: string) => {
  const { gates, board } = places[slug];
  return [...new Set([...gates.map((g) => g.model ?? "gate"), ...(board ? ["board"] : [])])];
};

/** The public roads a layout hangs off. */
export const outside = (slug: string) => [places[slug].approach, ...(places[slug].others ?? [])];
export const onRoad = (p: Pt, l: Layout) => l.roads.some((r) => inside(p, r)) || outside(l.slug).some((r) => inside(p, r));
