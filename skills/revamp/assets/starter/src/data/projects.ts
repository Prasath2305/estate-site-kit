import plotsJson from "./plots.json";

/** "ask" is for plans whose status the company has not confirmed. It is never shown as open or sold. */
export type PlotStatus = "available" | "booked" | "sold" | "ask";
export type Plot = {
  n: string;
  size: number;
  facing: string;
  status: PlotStatus;
  /** What the printed plan's colours said on the day it was printed, where the status is "ask". */
  seen?: "registered" | "booked" | "own" | "vacant";
};
export type Pt = [number, number];
export type LayoutPlot = Plot & { poly: Pt[] };
export type Layout = { slug: string; up: string; plots: LayoutPlot[]; roads: Pt[][]; green: Pt[][]; boundary: Pt[]; /** Further pieces of land, each with its own wall. */ also?: Pt[][] };

export type ProjectType = "Plots" | "Apartments" | "Villas";
export type ProjectStatus = "Open" | "Sold out" | "Completed";

export type Project = {
  slug: string;
  name: string;
  type: ProjectType;
  status: ProjectStatus;
  stop: Stop;
  address: string;
  /** rupees per square foot, for plots */
  rate?: number;
  /** smallest size on sale, for plots without plot records */
  minSize?: number;
  /** starting price in rupees, for homes */
  from?: number;
  sizes?: string;
  units: string;
  line: string;
  about: string;
  images: string[];
  features: string[];
  nearby?: [string, string][];
  approval?: string;
  brochure?: string;
  video?: { src: string; poster: string };
};

/** Places along the road, in order, nearest the city first. DEMO. */
export const stops = ["Northgate", "Midtown", "Southfield"] as const;
export type Stop = (typeof stops)[number];

/** DEMO projects. Replace every one, with a source for each fact in research/facts.md. */
export const projects: Project[] = [
  {
    slug: "sample-gardens",
    name: "Sample Gardens",
    type: "Plots",
    status: "Open",
    stop: "Midtown",
    address: "Sample village, Midtown",
    rate: 2000,
    sizes: "1,200 sq ft",
    units: "19 plots",
    line: "A made-up layout, to show how a traced plan becomes a place you can walk.",
    about: "Demo content. Nothing here is a real plot, size or price.",
    images: ["/img/demo/plots.jpg"],
    features: ["Demo feature"],
  },
  {
    slug: "sample-heights",
    name: "Sample Heights",
    type: "Apartments",
    status: "Open",
    stop: "Northgate",
    address: "Sample Road, Northgate",
    units: "1 and 2 BHK, stilt plus four floors",
    line: "A made-up block of flats, to show the floor picker.",
    about: "Demo content. Nothing here is a real flat, size or price.",
    images: ["/img/demo/flats.jpg"],
    features: ["Demo feature"],
  },
  {
    slug: "sample-villas",
    name: "Sample Villas",
    type: "Villas",
    status: "Sold out",
    stop: "Southfield",
    address: "Sample village, Southfield",
    units: "3 BHK villas",
    line: "A made-up project with photographs only.",
    about: "Demo content.",
    images: ["/img/demo/villas.jpg"],
    features: ["Demo feature"],
  },
];

export const plotRecords = plotsJson as unknown as Record<string, Plot[]>;
/** Projects with a traced plan in layouts.json, which is large and only loaded where a layout is drawn. */
export const mapped: string[] = ["sample-gardens"];

export const getProject = (slug: string) => projects.find((p) => p.slug === slug);
export const openProjects = projects.filter((p) => p.status === "Open");

/** How many plots are open, or undefined where nobody has confirmed it. */
export function availableCount(p: Project) {
  const plots = plotRecords[p.slug];
  return plots?.some((x) => x.status === "ask") ? undefined : plots?.filter((x) => x.status === "available").length;
}

/** Lowest price you can pay today: the smallest open plot at the listed rate, or the listed starting price. */
export function startingPrice(p: Project): number | undefined {
  if (p.from) return p.from;
  if (!p.rate) return undefined;
  const open = plotRecords[p.slug]?.filter((x) => x.status === "available").map((x) => x.size);
  const size = open?.length ? Math.min(...open) : p.minSize;
  return size ? size * p.rate : undefined;
}

export function priceLabel(p: Project) {
  if (p.rate) return `₹${p.rate.toLocaleString("en-IN")} per sq ft`;
  if (p.from) return `From ${lakhs(p.from)}`;
  return "Price on request";
}

export function lakhs(n: number) {
  if (n >= 1e7) return `₹${(n / 1e7).toFixed(2)} crore`;
  const l = n / 1e5;
  return `₹${l >= 100 ? l.toFixed(0) : l.toFixed(1).replace(/\.0$/, "")} lakh`;
}

export const rupees = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;

export function emi(principal: number, ratePct: number, years: number) {
  const r = ratePct / 1200;
  const n = years * 12;
  return (principal * r * (1 + r) ** n) / ((1 + r) ** n - 1);
}

export function principalFor(monthly: number, ratePct: number, years: number) {
  const r = ratePct / 1200;
  const n = years * 12;
  return (monthly * ((1 + r) ** n - 1)) / (r * (1 + r) ** n);
}
