import { site } from "@/data/site";

/** Where the sun stands over the place in src/data/site.ts, and the light that comes with it. */
const LAT = (site.region.lat * Math.PI) / 180;
const LON = site.region.lon;
const rad = Math.PI / 180;

const dayOfYear = (d: Date) => Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(d.getFullYear(), 0, 0)) / 864e5);

export type SunDay = { decl: number; noon: number; rise: number; set: number };

/** Sunrise, sunset and solar noon in local time, in decimal hours. Good to a few minutes. */
export function sunDay(date = new Date()): SunDay {
  const n = dayOfYear(date);
  const b = (2 * Math.PI * (n - 81)) / 364;
  const eot = 9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b);
  const decl = 23.45 * rad * Math.sin((2 * Math.PI * (284 + n)) / 365);
  const noon = 12 + (site.region.utc * 15 - LON) * (4 / 60) - eot / 60;
  const half = Math.acos((Math.sin(-0.833 * rad) - Math.sin(LAT) * Math.sin(decl)) / (Math.cos(LAT) * Math.cos(decl))) / rad / 15;
  return { decl, noon, rise: noon - half, set: noon + half };
}

const BEARING: Record<string, number> = { North: 0, East: 90, South: 180, West: 270 };

/** Altitude in degrees, and a unit vector in the scene, where -z is whatever way is up on the plan. */
export function sunAt(day: SunDay, hour: number, up: string) {
  const h = (hour - day.noon) * 15 * rad;
  const sinAlt = Math.sin(LAT) * Math.sin(day.decl) + Math.cos(LAT) * Math.cos(day.decl) * Math.cos(h);
  const alt = Math.asin(sinAlt);
  const az = Math.atan2(-Math.cos(day.decl) * Math.sin(h), Math.sin(day.decl) * Math.cos(LAT) - Math.cos(day.decl) * Math.sin(LAT) * Math.cos(h));
  const phi = az - BEARING[up] * rad;
  return { alt: alt / rad, dir: [Math.sin(phi) * Math.cos(alt), Math.sin(alt), -Math.cos(phi) * Math.cos(alt)] as [number, number, number] };
}

export function clock(hour: number) {
  const m = Math.round((((hour % 24) + 24) % 24) * 60) % 1440;
  const h = Math.floor(m / 60);
  return `${h % 12 || 12}:${String(m % 60).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`;
}

/* Sky and light by the sun's altitude. Colours run through the brand navy at night. */
type Key = { at: number; zenith: string; horizon: string; glow: string; sun: string; power: number; sky: number; fog: number; night: number };
export const keys: Key[] = [
  { at: -14, zenith: "#1a2258", horizon: "#3a4480", glow: "#454d8c", sun: "#aebcec", power: 1.9, sky: 1.9, fog: 0.001, night: 1 },
  { at: -6, zenith: "#2a3372", horizon: "#8f7ca0", glow: "#f0a07a", sun: "#aeb4e0", power: 0.9, sky: 1.15, fog: 0.001, night: 1 },
  { at: -1, zenith: "#5a72ae", horizon: "#f0bfa0", glow: "#ffb070", sun: "#ffb27a", power: 0.9, sky: 1, fog: 0.0011, night: 0.8 },
  { at: 4, zenith: "#86aad6", horizon: "#fae0c6", glow: "#ffd9a4", sun: "#ffc78c", power: 3, sky: 1.1, fog: 0.0012, night: 0.1 },
  { at: 14, zenith: "#78b0e0", horizon: "#f1efe8", glow: "#fff2d8", sun: "#ffe6c4", power: 3.7, sky: 1.15, fog: 0.0008, night: 0 },
  { at: 40, zenith: "#62a3de", horizon: "#e4eff5", glow: "#ffffff", sun: "#fff3e0", power: 3.9, sky: 1.1, fog: 0.0006, night: 0 },
  { at: 90, zenith: "#569bdb", horizon: "#e2eef6", glow: "#ffffff", sun: "#fff6e8", power: 3.9, sky: 1.1, fog: 0.0006, night: 0 },
];
