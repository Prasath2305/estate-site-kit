import json from "./logo.json";

export type Mark = {
  viewBox: string;
  /** Leave `fill` out for strokes that follow the ground they stand on. */
  paths: { d: string; fill?: string; rule?: "evenodd" | "nonzero" }[];
  image: { src: string; /** A version for dark grounds. */ light?: string; w: number; h: number } | null;
};
export const mark = json as Mark;
