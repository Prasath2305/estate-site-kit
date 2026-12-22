import { bare } from "./parts";
import { lakhs, type LayoutPlot, type Project } from "./projects";

type Facts = { project: Project; plot: LayoutPlot; price: number; /** How many plots the layout has. */ count: number; /** Today's sunset, as a clock time. */ sunset: string };
type Line = {
  /** When the line is on screen, on the same scale as the camera stops in src/world/story.ts. */
  at: [number, number];
  title: string;
  text: string;
};
type Words = { intro: string; poster: string; gate: Omit<Line, "at">; street: string };

const num = (n: number) => n.toLocaleString("en-IN");

/** What each project's walk says that others don't. Everything here is on its plan or brochure. */
export const walkWords: Record<string, Words> = {
  "sample-gardens": {
    intro: "This is a made-up layout, to show what a traced plan turns into.",
    poster: "/img/estate/sample-gardens.jpg",
    gate: { title: "In through the gate", text: "Demo text. Say how far the station and the main road are, if the brochure does." },
    street: "Demo text. Say how wide the roads are, from the plan.",
  },
};

/** The lines of a walk, in order. A project with nothing left to sell is never described as if it had. */
export function walkLines(slug: string, { project, plot, price, count, sunset }: Facts): Line[] {
  const { gate, street } = walkWords[slug];
  const side = plot.facing.split("-").at(-1)!.toLowerCase();
  const evening = side === "west" ? `The front faces west, so you get the last of the sun. Today it sets here at ${sunset}.` : `The house faces ${plot.facing.toLowerCase()}. Today the sun sets here at ${sunset}.`;
  const number = bare(plot.n);
  const size = `${num(plot.size)} square feet, facing ${plot.facing.toLowerCase()}.`;
  const start: Line[] = [{ at: [1.0, 1.62], ...gate }, { at: [1.95, 2.6], title: "Down the street", text: street }];
  if (project.status !== "Open")
    return [
      ...start,
      { at: [3.1, 4.6], title: project.status === "Sold out" ? `All ${count} plots are sold` : "A finished layout", text: `The houses are examples, to show how the plots sit. This is plot ${number}: ${size}` },
      { at: [5.45, 5.95], title: "Evening, from the terrace", text: evening },
    ];
  return [
    ...start,
    {
      at: [2.9, 3.5],
      title: `This is plot ${number}`,
      text: `${size} ${plot.status === "available" ? (price ? `It's open, at ${lakhs(price)}.` : "It's open. Ask for the price.") : plot.status === "ask" ? `${price ? `${lakhs(price)} at the listed rate. ` : ""}Ask if it's still open.` : `It's ${plot.status}, but others on this street are open.`}`,
    },
    { at: [3.75, 4.75], title: "Now put a house on it", text: "Ground floor, first floor, terrace. The house is an example. The plot under it is real." },
    { at: [5.45, 5.95], title: "Evening, from the terrace", text: evening },
  ];
}
