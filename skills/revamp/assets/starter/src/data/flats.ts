import type { Pt } from "./projects";

/** One kind of flat, the same on every floor. */
export type FlatType = {
  letter: string;
  bhk: 1 | 2;
  /** Saleable area in square feet, from the brochure's table. */
  size: number;
  /** Undivided share of the land, in square feet, where the plan states it. */
  uds?: number;
  /** Where it sits in the building, worked out from the plan and its compass. */
  corner: string;
  /** Its rooms, in feet, as drawn on the typical floor plan. */
  poly: Pt[];
  /** Balconies and utility decks outside the main walls. */
  decks: Pt[][];
};

export type Block = {
  slug: string;
  /** Compass direction at the top of the plan. */
  up: string;
  floors: number;
  /** Floor to floor, and the parking stilt under the first floor, in feet. */
  storey: number;
  stilt: number;
  /** The outer walls of a typical floor. */
  outline: Pt[];
  /** The corridor and lift lobby between the flats. */
  core: Pt[];
  lift: Pt[];
  stair: Pt[];
  flats: FlatType[];
};

export const box = (x0: number, z0: number, x1: number, z1: number): Pt[] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];

/*
 * DEMO block. To trace a real one, read the typical floor plan at a known scale, turn pixels into
 * feet, and say here which page of which file it came from. Sizes come from the plan's own table.
 */
const sample: Block = {
  slug: "sample-heights",
  up: "North",
  floors: 4,
  storey: 10,
  stilt: 10,
  outline: box(0, 0, 46, 84),
  core: box(19, 32, 46, 52),
  lift: box(24, 33, 31, 41),
  stair: box(31, 38, 46, 46),
  flats: [
    { letter: "A", bhk: 2, size: 900, corner: "north-west corner", poly: box(0, 0, 23, 32), decks: [box(-4, 4, 0, 14)] },
    { letter: "B", bhk: 2, size: 900, corner: "north-east corner", poly: box(23, 0, 46, 32), decks: [box(46, 4, 50, 14)] },
    { letter: "C", bhk: 1, size: 600, corner: "middle of the west side", poly: box(0, 32, 19, 52), decks: [box(-4, 36, 0, 46)] },
    { letter: "D", bhk: 2, size: 900, corner: "south-west corner", poly: box(0, 52, 23, 84), decks: [box(-4, 68, 0, 78)] },
    { letter: "E", bhk: 2, size: 900, corner: "south-east corner", poly: box(23, 52, 46, 84), decks: [box(46, 68, 50, 78)] },
  ],
};

export const blocks: Record<string, Block> = { [sample.slug]: sample };

const FLOORS = ["Stilt", "First", "Second", "Third", "Fourth", "Fifth", "Sixth", "Seventh", "Eighth", "Ninth", "Tenth"];
export const floorName = (n: number) => FLOORS[n] ?? `Floor ${n}`;
