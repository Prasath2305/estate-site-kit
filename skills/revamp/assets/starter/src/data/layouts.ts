import layoutsJson from "./layouts.json";
import type { Layout } from "./projects";

/** Traced plans by project, in feet. Kept out of projects.ts so pages without a layout don't load them. */
export const layouts = layoutsJson as unknown as Record<string, Layout>;
