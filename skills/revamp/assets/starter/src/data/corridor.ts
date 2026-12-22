import { projects, stops, type Project, type Stop } from "./projects";

/* The road as a sketch. The order of the stops is true. The distances between them, and where a
   lantern hangs round its stop, are set so that the names can be read. None of it is a map. */

const FIRST = -1700, LAST = 1950;
const COUNT: number = stops.length;
/** Feet along the model, away from the city being positive. Move a stop by hand if two names collide. */
export const STOP_Z = Object.fromEntries(
  stops.map((s, i) => [s, Math.round(FIRST + ((LAST - FIRST) * (i + (COUNT < 2 ? 0.5 : 0))) / Math.max(1, COUNT - 1))]),
) as Record<Stop, number>;
export const END = { from: -2900, to: 3300 };
/** The same curve is written out in the shader in road.ts. Change both or neither. */
export const roadX = (z: number) => 900 + 150 * Math.sin(z / 760) + 40 * Math.sin(z / 290);

/** Lanterns moved by hand: how far off the road, how far along from the stop, and how high. */
const SPOT: Record<string, [number, number, number]> = {};

/** Otherwise they stand in one column behind their stop, or two where it has many, higher the further back. */
function spot(i: number, of: number, stop: number): [number, number, number] {
  const cols = of > 4 ? 2 : 1;
  const span = Math.min(1500, 330 * (of - 1));
  const off = (of === 1 ? -200 : -200 - span / 2 + (span * i) / (of - 1)) + (stop % 2 ? 150 : 0);
  return [Math.round(off), cols === 2 ? (i % 2 ? 130 : -330) : -60, Math.round(150 + Math.max(0, off + 760) * 0.13)];
}

/** Nudges a stop's name along the road, clear of the lanterns round it. */
export const NAME_Z: Partial<Record<Stop, number>> = {};

export type Lantern = { p: Project; x: number; y: number; z: number; open: boolean };

/** Every project in order down the road, those on sale first at each stop. */
export const lanterns: Lantern[] = stops.flatMap((s, k) => {
  const here = projects.filter((p) => p.stop === s).sort((a, b) => +(b.status === "Open") - +(a.status === "Open"));
  return here.map((p, i) => {
    const [dx, dz, y] = SPOT[p.slug] ?? spot(i, here.length, k);
    const z = STOP_Z[s] + dz;
    return { p, x: roadX(z) + dx, y, z, open: p.status === "Open" };
  });
});
