"use client";
import { useMemo, useState } from "react";
import { layouts } from "@/data/layouts";
import { getProject, openProjects, stops, type LayoutPlot } from "@/data/projects";
import { partNames, partOf, plotName } from "@/data/parts";
import { doubtful } from "@/world/plan";

export const FACINGS = ["Any", "East", "West", "North", "South"];
/** Filters and choice for one layout, shared by the model and the panel beside it. */
export function usePlots(slug: string) {
  const [picked, setPicked] = useState<string | null>(null);
  const [facing, setFacing] = useState("Any");
  const [part, setPart] = useState("");
  const [cap, setCap] = useState<number | null>(null);
  const layout = layouts[slug];
  const project = getProject(slug)!;
  /** Nothing where the company posts no price. Then the page says to ask, and never works one out. */
  const rate = project.rate ?? 0;
  const priced = rate > 0;
  /** Sold out or completed: nothing here can be bought. */
  const closed = project.status !== "Open";
  /** The company has not confirmed which plots are open, so all the page can do is say which to ask about. */
  const asking = !closed && layout.plots.some((p) => p.status === "ask");
  const open = useMemo(
    () => (closed ? [] : layout.plots.filter((p) => p.status === "available" || (p.status === "ask" && p.seen !== "registered" && p.seen !== "booked"))),
    [layout, closed],
  );
  const parts = useMemo(() => {
    const all = [...new Set(layout.plots.map((p) => partOf(p.n)).filter(Boolean))];
    return all.length > 1 ? all.map((id) => ({ id, name: partNames[id] })) : [];
  }, [layout]);
  const list = closed ? layout.plots : open;
  const prices = priced ? open.map((p) => p.size * rate) : [];
  const lo = prices.length ? Math.floor(Math.min(...prices) / 1e5) * 1e5 : 0;
  const hi = prices.length ? Math.ceil(Math.max(...prices) / 1e5) * 1e5 : 1e5;
  const budget = cap ?? hi;
  const filtered = facing !== "Any" || budget < hi || part !== "";
  const shown = useMemo(
    () => list.filter((p) => (facing === "Any" || p.facing.includes(facing)) && (closed || p.size * rate <= budget) && (!part || partOf(p.n) === part)),
    [list, facing, budget, rate, part, closed],
  );
  const matches = useMemo(() => (filtered ? new Set(shown.map((p) => p.n)) : null), [filtered, shown]);
  const plot = layout.plots.find((p) => p.n === picked);
  /** Plots on sale elsewhere, nearest stop on the road first. */
  const nearby = useMemo(() => {
    const here = stops.indexOf(project.stop);
    return openProjects.filter((p) => p.type === "Plots").sort((a, b) => Math.abs(stops.indexOf(a.stop) - here) - Math.abs(stops.indexOf(b.stop) - here)).slice(0, 3);
  }, [project]);
  return { slug, layout, project, rate, priced, closed, asking, open, lo, hi, budget, setCap, facing, setFacing, parts, part, setPart, shown, matches, picked, setPicked, plot, nearby };
}
export type Plots = ReturnType<typeof usePlots>;

/** Where a plot stands, in a few words that claim no more than is known. */
export function standing(p: LayoutPlot, closed: boolean) {
  if (p.status === "available") return "open";
  if (p.status !== "ask") return p.status;
  if (closed) return "not on sale";
  if (p.seen === "registered") return "marked registered on the printed plan";
  if (p.seen === "booked") return "marked booked on the printed plan";
  return "ask if it's open";
}
export { doubtful, partOf, plotName };
