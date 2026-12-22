/* Kept apart from the engine so pages can hold the controls without loading three.js. */
export type Controls = {
  /** Place on the home page walk. */
  t: number;
  /** 0 follows the walk, 1 is the view over the plan. */
  plan: number;
  /** 0 to 1, how much of the story house is up. */
  build: number;
  /** 0 to 1, how strongly open plots are marked on the ground. */
  marks: number;
  hour: number;
  spin: number;
  tilt: number;
  zoom: number;
  walking: boolean;
  yaw: number;
  pitch: number;
  /** Walking input, each from -1 to 1. */
  ahead: number;
  aside: number;
  quick: boolean;
  /** Pointer position from -1 to 1, for a slight look about. */
  px: number;
  py: number;
  /** Pixels on the right covered by a panel. */
  cover: number;
  set: (change: Partial<Omit<Controls, "set">>) => void;
};

/** Plain mutable state, read by the engine every frame. Changing it never re-renders the page. */
export const controls = (o: Partial<Controls> = {}): Controls => {
  const c: Controls = {
    t: 0, plan: 1, build: 0, marks: 1, hour: 8.2, spin: -0.95, tilt: 0.8, zoom: 1.04, walking: false, yaw: 0, pitch: 0, ahead: 0, aside: 0, quick: false, px: 0, py: 0, cover: 0, ...o,
    set: (change) => void Object.assign(c, change),
  };
  return c;
};
