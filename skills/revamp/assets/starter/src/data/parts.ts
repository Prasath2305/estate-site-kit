/**
 * Layouts whose plot numbers start again in each phase. Number those plots "P1-12" and name the
 * part here: { P1: "Phase 1", P2: "Phase 2" }. A dash in a plot number means nothing unless what
 * comes before it is listed.
 */
export const partNames: Record<string, string> = {};

const cut = (n: string) => {
  const i = n.lastIndexOf("-");
  return i > 0 && partNames[n.slice(0, i)] ? i : -1;
};
export const partOf = (n: string) => n.slice(0, Math.max(0, cut(n)));
/** The number as it is painted on the ground. */
export const bare = (n: string) => n.slice(cut(n) + 1);
export const plotName = (n: string) => (partOf(n) ? `${partNames[partOf(n)]}, plot ${bare(n)}` : `Plot ${n}`);
