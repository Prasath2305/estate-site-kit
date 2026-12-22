"use client";
import { useEffect, useRef } from "react";
import { useStore } from "@/lib/store";
import VisitForm from "./VisitForm";
import { site } from "@/data/site";

export default function VisitDialog() {
  const { visit, closeVisit } = useStore();
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (visit && !d.open) d.showModal();
    if (!visit && d.open) d.close();
  }, [visit]);
  return (
    <dialog
      ref={ref}
      onClose={closeVisit}
      onClick={(e) => e.target === e.currentTarget && closeVisit()}
      aria-labelledby="visit-title"
      className="w-[min(100vw,44rem)] max-sm:mb-0 max-sm:w-full"
    >
      {visit && (
        <div data-lenis-prevent className="max-h-[92dvh] overflow-y-auto bg-white p-7 text-ink sm:p-12">
          <div className="mb-8 flex items-start justify-between gap-6">
            <h2 id="visit-title" className="display text-d3">{site.visit.title}</h2>
            <button onClick={closeVisit} className="grid size-11 shrink-0 place-items-center hover:bg-mist" aria-label="Close">
              <svg viewBox="0 0 24 24" className="size-6" stroke="currentColor" strokeWidth="1.4" aria-hidden><path d="m5 5 14 14M19 5 5 19" /></svg>
            </button>
          </div>
          <VisitForm key={`${visit.project}-${visit.plot}`} {...visit} />
        </div>
      )}
    </dialog>
  );
}
