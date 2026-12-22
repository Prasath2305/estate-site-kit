import json from "./journal.json";

export type Article = { slug: string; title: string; category: string; /** YYYY-MM-DD */ date: string; summary: string; image: string; body: string[] };
export const journal = json as Article[];
