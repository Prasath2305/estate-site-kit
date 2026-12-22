import { lanterns } from "@/data/corridor";
import { site } from "@/data/site";
import { lakhs, mapped, openProjects, startingPrice, type Project } from "@/data/projects";

const COUNT = ["None", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen", "Twenty"];
const count = (n: number) => COUNT[n] ?? String(n);
const all = count(lanterns.length), open = count(openProjects.length);

export const opening = {
  title: "We turn open land into neighbourhoods",
  text: `${site.name} sells plots, villas and flats ${site.region.where}. ${all} projects so far, and ${open.toLowerCase()} on sale today.`,
  all: `See all ${all.toLowerCase()} projects`,
};

/** The story, scene by scene, with when each one is on screen. Times match src/world/film.ts. */
export const scenes: { at: [number, number]; title: string; text: string; still: string; alt: string }[] = [
  { at: [0.42, 0.98], title: "It starts with the papers", text: "Before a plot is sold, the title of the land is checked. Then surveyors mark it out with stones and string.", still: "survey", alt: "Survey stones and string lines across open land at sunrise" },
  { at: [1.3, 2.08], title: "Then the layout goes in", text: `Roads, drains, a compound wall and street lights. Approved means ${site.authority} has passed the plan.`, still: "layout", alt: "Roads, plots and a compound wall laid out on cleared land" },
  { at: [2.38, 3.12], title: "A house on your plot", text: "Some projects sell the plot, and you build when you're ready. Others sell the villa or the flat.", still: "house", alt: "A two storey house on its plot, across the street from a park" },
  { at: [3.55, 4.3], title: "And then, neighbours", text: `${site.founded ? `${site.short} was founded in ${site.founded}. ` : ""}Streets like this take a few years to fill.`, still: "street", alt: "The same street years later, at dusk, with houses, trees and a family walking" },
];

export const road = {
  title: `${all} projects, one road`,
  text: `Every lantern is a ${site.short} project, hung near its closest stop on ${site.region.road}. The bright ones are on sale.`,
  note: "A sketch of the road, not a map.",
  /** For the version without the 3D road. */
  plain: `All within reach of ${site.region.road}. The stops run outwards from the city.`,
};
export const example = `This street is an example, not a ${site.short} project. The houses, gate and trees are illustrative.`;

/** What to say about a project in one line. */
export function brief(p: Project) {
  const price = startingPrice(p);
  return {
    where: `${p.type} in ${p.stop}`,
    price: p.status !== "Open" ? p.status : price ? `From ${lakhs(price)}` : "Price on request",
    walk: mapped.includes(p.slug),
  };
}
