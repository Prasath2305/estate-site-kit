import { site } from "@/data/site";

/** Where this copy of the site lives, so shared links and pictures work before it moves to the client's domain. Server only. */
const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;
export const base = site.status === "live" ? site.url : host ? `https://${host}` : "http://localhost:3000";
