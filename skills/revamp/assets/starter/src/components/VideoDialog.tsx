"use client";
import { useEffect, useRef } from "react";

export default function VideoDialog({ open, onClose, src, poster, label, tall = false }: { open: boolean; onClose: () => void; src: string; poster: string; label: string; tall?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (open && !d?.open) d?.showModal();
    if (!open && d?.open) d.close();
  }, [open]);
  return (
    <dialog ref={ref} onClose={onClose} onClick={(e) => e.target === e.currentTarget && onClose()} aria-label={label} className={`bg-black ${tall ? "h-[min(88dvh,60rem)]" : "w-[min(96vw,80rem)]"}`}>
      {open && (
        <>
          <video src={src} poster={poster} controls autoPlay playsInline className={tall ? "h-full w-auto" : "block w-full"} />
          <button onClick={onClose} className="btn btn-light absolute right-4 top-4 min-h-10! px-5!">Close</button>
        </>
      )}
    </dialog>
  );
}
