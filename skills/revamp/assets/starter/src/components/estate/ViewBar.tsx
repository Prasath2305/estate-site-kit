"use client";
import type { Controls } from "@/world/controls";
import Daylight from "./Daylight";

function Key({ label, d, onClick }: { label: string; d: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} aria-label={label} title={label} className="grid min-h-12 w-12 place-items-center border-r border-line bg-white text-ink transition-colors hover:bg-brass-soft max-sm:w-11">
      <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden><path d={d} /></svg>
    </button>
  );
}

/** Turn, zoom, move the sun, or go down to street level. */
export default function ViewBar({ ctl, onStroll, className = "" }: { ctl: Controls; onStroll: () => void; className?: string }) {
  const turn = (a: number) => {
    ctl.set({ spin: ctl.spin + a });
  };
  const zoom = (k: number) => {
    ctl.set({ zoom: Math.min(2.6, Math.max(0.7, ctl.zoom * k)) });
  };
  return (
    <div className={`absolute flex items-stretch ${className}`}>
      <Key label="Turn left" d="M15 5 8 12l7 7" onClick={() => turn(0.5)} />
      <Key label="Turn right" d="m9 5 7 7-7 7" onClick={() => turn(-0.5)} />
      <Key label="Closer" d="M12 5v14M5 12h14" onClick={() => zoom(1.25)} />
      <Key label="Further away" d="M5 12h14" onClick={() => zoom(0.8)} />
      <Daylight ctl={ctl} className="w-60 max-xl:hidden" />
      <button type="button" onClick={onStroll} className="btn btn-ink max-sm:px-4!">Walk around</button>
    </div>
  );
}
