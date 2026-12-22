"use client";
import { useEffect, useRef, useState } from "react";
import { layouts } from "@/data/layouts";
import { getProject } from "@/data/projects";
import type { Controls } from "@/world/controls";
import type { Estate } from "@/world/estate";
import { furniture } from "@/world/plan";
import { useStage } from "./useStage";

type Props = {
  slug: string;
  ctl: Controls;
  estate: React.RefObject<Estate | null>;
  /** Whether dragging turns the model and a tap picks a plot. */
  live: boolean;
  walking: boolean;
  picked: string | null;
  matches: Set<string> | null;
  onPick: (n: string | null) => void;
  onNear?: (n: string | null, on: boolean) => void;
  onLight?: (hour: number, altitude: number) => void;
  onReady?: () => void;
  onFail?: () => void;
};

/** Puts a 3D layout on the page, draws only while it is on screen, and turns drags into looking. */
export default function EstateCanvas({ slug, ctl, estate, live, walking, picked, matches, onPick, onNear, onLight, onReady, onFail }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [over, setOver] = useState(false);
  const [held, setHeld] = useState(false);
  const says = useRef({ onNear, onLight });
  const drag = useRef<{ x: number; y: number; spin: number; tilt: number; yaw: number; pitch: number; far: number } | null>(null);

  useEffect(() => {
    says.current = { onNear, onLight };
  });
  useStage(ref, estate, slug, {
    extra: furniture(slug),
    make: async (el, kit, light) => {
      const { Estate } = await import("@/world/estate");
      return new Estate(el, layouts[slug], kit, { onHover: (n) => setOver(!!n), onNear: (n, on) => says.current.onNear?.(n, on), onLight: (h, a) => says.current.onLight?.(h, a) }, { ctl, name: getProject(slug)!.name, light, closed: getProject(slug)!.status !== "Open" });
    },
    onReady,
    onFail,
  });

  useEffect(() => estate.current?.pick(picked), [picked, estate]);
  useEffect(() => estate.current?.filter(matches), [matches, estate]);

  const down = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!live && !walking) return;
    drag.current = { x: e.clientX, y: e.clientY, spin: ctl.spin, tilt: ctl.tilt, yaw: ctl.yaw, pitch: ctl.pitch, far: 0 };
    e.currentTarget.setPointerCapture(e.pointerId);
    setHeld(true);
  };
  const move = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const d = drag.current;
    if (!d) {
      ctl.set({ px: (e.clientX / window.innerWidth) * 2 - 1, py: (e.clientY / window.innerHeight) * 2 - 1 });
      if (live && !walking && e.pointerType === "mouse") estate.current?.point(estate.current.plotAt(e.clientX, e.clientY));
      return;
    }
    const dx = e.clientX - d.x, dy = e.clientY - d.y;
    d.far = Math.max(d.far, Math.hypot(dx, dy));
    if (walking) {
      ctl.set({ yaw: d.yaw + dx * 0.0042, pitch: Math.min(0.7, Math.max(-0.6, d.pitch + dy * 0.0035)) });
    } else {
      const mouse = e.pointerType === "mouse";
      ctl.set({ spin: d.spin - dx * 0.006, tilt: mouse ? Math.min(1.12, Math.max(0, d.tilt - dy * 0.003)) : ctl.tilt });
    }
  };
  const up = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const d = drag.current;
    drag.current = null;
    setHeld(false);
    if (d && d.far < 6 && live && !walking) onPick(estate.current?.plotAt(e.clientX, e.clientY) ?? null);
  };

  return (
    <canvas
      ref={ref}
      aria-hidden
      className="absolute inset-0 h-full w-full select-none"
      style={{ touchAction: walking ? "none" : "pan-y", cursor: live || walking ? (held ? "grabbing" : over ? "pointer" : "grab") : undefined }}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={() => {
        drag.current = null;
        setHeld(false);
      }}
      onPointerLeave={() => estate.current?.point(null)}
    />
  );
}
