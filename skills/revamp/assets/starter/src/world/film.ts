import type { SunDay } from "./sun";
import { ease } from "./story";

/* The camera and the clock for the home page, with no three.js, so the page can read the timings too. */

type Stop = { t: number; pos: [number, number, number]; look: [number, number, number]; fov: number };

const street: Stop[] = [
  // Open land at sunrise, looking east from the path
  { t: 0, pos: [-430, 40, -34], look: [0, 4, 46], fov: 38 },
  { t: 0.5, pos: [-352, 20, -20], look: [0, 4, 30], fov: 40 },
  { t: 1.0, pos: [-316, 24, 14], look: [0, 0, 0], fov: 42 },
  // Up, to watch the layout go in
  { t: 1.55, pos: [-330, 118, 92], look: [0, 0, -14], fov: 42 },
  { t: 2.0, pos: [-232, 78, 96], look: [10, 0, -16], fov: 42 },
  // Down in the park, across the street from a house going up
  { t: 2.4, pos: [-84, 8.4, 33], look: [-40, 10.5, -36], fov: 48 },
  { t: 3.05, pos: [-78, 8, 36], look: [-41, 11.5, -36], fov: 48 },
  // Back down the street and out through the gate, as it fills
  { t: 3.45, pos: [-126, 8.5, 10], look: [0, 10, -6], fov: 46 },
  { t: 3.8, pos: [-148, 8, 3], look: [0, 9.5, -1], fov: 44 },
  { t: 4.2, pos: [-262, 10, 1], look: [0, 10, 0], fov: 40 },
];
const wide: Stop[] = [
  { t: 4.6, pos: [-760, 360, -90], look: [300, 0, 60], fov: 42 },
  { t: 5.1, pos: [-2420, 1650, -600], look: [900, -260, 150], fov: 46 },
  { t: 6, pos: [-2560, 1700, -600], look: [900, -260, 150], fov: 46 },
];
// A tall screen looks down the road from the city end.
const tall: Stop[] = [
  { t: 4.6, pos: [-640, 520, -420], look: [300, 0, 60], fov: 56 },
  { t: 5.1, pos: [560, 3500, -3900], look: [860, 0, 900], fov: 52 },
  { t: 6, pos: [560, 3600, -4000], look: [860, 0, 900], fov: 52 },
];

export type Shot = Stop & { yaw: number; pitch: number };
const turn = (list: Stop[]): Shot[] => {
  let last = -Math.PI / 2;
  return list.map((s) => {
    const [x, y, z] = [0, 1, 2].map((i) => s.look[i] - s.pos[i]);
    let yaw = Math.atan2(-x, -z);
    // Go the short way round.
    while (yaw - last > Math.PI) yaw -= Math.PI * 2;
    while (last - yaw > Math.PI) yaw += Math.PI * 2;
    last = yaw;
    return { ...s, yaw, pitch: Math.atan2(y, Math.hypot(x, z)) };
  });
};
// The middle of a tall screen is all it has, so the house goes there.
const upright = street.map((s) => (s.t === 2.4 || s.t === 3.05 ? { ...s, look: [-23, s.look[1] - 1, -36] as [number, number, number] } : s));
const cuts = { wide: turn([...street, ...wide]), tall: turn([...upright, ...tall]) };
export const film = (portrait: boolean) => (portrait ? cuts.tall : cuts.wide);

const at = [0, 0.5, 1.0, 1.55, 2.4, 3.05, 3.5, 3.8, 4.15, 4.6, 5.1];
export const FILM = {
  end: 6,
  /** From here on the road and its lanterns can be used. */
  road: 5,
  hour: (d: SunDay, t: number) => ease(at, [d.rise + 0.4, d.rise + 0.65, d.rise + 1.2, 8.6, 10.2, 11.6, d.set - 1.1, d.set - 0.3, d.set + 0.2, d.set + 0.6, d.set + 1.15], t),
};
