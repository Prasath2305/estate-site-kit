"use client";
import { useState } from "react";
import type { Controls } from "@/world/controls";
import { clock, sunDay } from "@/world/sun";

/** Drag the sun across today's sky. Times are worked out for the place in src/data/site.ts. */
export default function Daylight({ ctl, className = "" }: { ctl: Controls; className?: string }) {
  const [day] = useState(() => sunDay());
  const [hour, setHour] = useState(() => Math.min(20, Math.max(5, Math.round((ctl.hour % 24) * 4) / 4)));
  const lo = 5, hi = 20;
  return (
    <label className={`block bg-white px-5 pb-1 pt-3 text-ink ${className}`}>
      <span className="flex justify-between gap-6"><span className="text-slate">Time of day</span><output className="tnum">{clock(hour)}</output></span>
      <input
        type="range"
        className="slider"
        min={lo}
        max={hi}
        step={0.25}
        value={hour}
        aria-valuetext={clock(hour)}
        style={{ "--v": `${((hour - lo) / (hi - lo)) * 100}%` } as React.CSSProperties}
        onChange={(e) => {
          setHour(+e.target.value);
          ctl.set({ hour: +e.target.value });
        }}
      />
      <span className="sr-only">Sunrise today is at {clock(day.rise)} and sunset at {clock(day.set)}.</span>
    </label>
  );
}
