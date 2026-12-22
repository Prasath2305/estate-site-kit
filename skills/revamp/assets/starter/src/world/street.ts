import type { Layout, LayoutPlot, Pt } from "@/data/projects";

/* The street on the home page. It is an example and not a real project, so nothing here has a name, a size or a price. */

const box = (x0: number, z0: number, x1: number, z1: number): Pt[] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
export const HALF = { x: 190, z: 129 };
/** The plot the house goes up on, across from the park. */
export const HERO = "n4";

const rows = [
  { id: "n", z: [-59, -15], facing: "South" },
  { id: "bn", z: [-103, -59], facing: "North" },
  { id: "s", z: [15, 59], facing: "North" },
  { id: "bs", z: [59, 103], facing: "South" },
];
const PARK = ["s3", "s4", "s5"];
const lots: LayoutPlot[] = rows.flatMap((r) => {
  const run = (x0: number, x1: number, n: number, from: number) =>
    Array.from({ length: n }, (_, i): LayoutPlot => {
      const w = (x1 - x0) / n;
      const id = `${r.id}${from + i}`;
      return { n: id, size: 0, facing: r.facing, status: id === HERO ? "available" : "sold", poly: box(x0 + i * w, r.z[0], x0 + (i + 1) * w, r.z[1]) };
    });
  return [...run(-186, 56, 7, 0), ...run(80, 186, 3, 7)];
});

export const street: Layout = {
  slug: "example-street",
  up: "North",
  plots: lots.filter((p) => !PARK.includes(p.n)),
  roads: [box(-206, -15, 186, 15), box(-186, -127, 186, -103), box(-186, 103, 186, 127), box(56, -127, 80, 127)],
  green: [box(-186 + 3 * (242 / 7), 15, -186 + 6 * (242 / 7), 59)],
  boundary: box(-HALF.x, -HALF.z, HALF.x, HALF.z),
};

/** A tank, as the old rain-fed lakes are called here. */
export const tank: Pt[] = Array.from({ length: 40 }, (_, i) => {
  const a = (i / 40) * Math.PI * 2;
  const r = 1 + 0.12 * Math.sin(a * 3 + 1) + 0.07 * Math.sin(a * 5);
  return [70 + Math.cos(a) * 250 * r, 262 + Math.sin(a) * 92 * r];
});
