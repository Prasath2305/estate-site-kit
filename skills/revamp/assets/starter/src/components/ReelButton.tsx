"use client";
import { useState } from "react";
import VideoDialog from "./VideoDialog";

export default function ReelButton({ src, poster, label }: { src: string; poster: string; label: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="btn btn-line">
        <svg viewBox="0 0 16 16" className="size-3" fill="currentColor" aria-hidden><path d="M3 1.5v13l11-6.5z" /></svg>
        Watch the {label}
      </button>
      <VideoDialog open={open} onClose={() => setOpen(false)} src={src} poster={poster} label={label} tall />
    </>
  );
}
