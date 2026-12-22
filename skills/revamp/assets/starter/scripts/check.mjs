/** Runs every check at once: types, lint, content and layouts. `npm run check` */
import { spawn } from "node:child_process";
import { root } from "./load.mjs";

const jobs = {
  types: ["node_modules/typescript/bin/tsc", "--noEmit"],
  lint: ["node_modules/eslint/bin/eslint.js", "src"],
  content: ["scripts/check-site.mjs"],
  layouts: [".claude/skills/add-project-layout/scripts/check.mjs"],
};
const done = await Promise.all(
  Object.entries(jobs).map(
    ([name, args]) =>
      new Promise((ok) => {
        const p = spawn(process.execPath, args, { cwd: root });
        let out = "";
        p.stdout.on("data", (d) => (out += d));
        p.stderr.on("data", (d) => (out += d));
        p.on("close", (code) => ok({ name, code, out: out.trim() }));
      }),
  ),
);
for (const { name, code, out } of done) console.log(`${code ? "FAIL" : "ok  "} ${name}${out ? `\n${out.replace(/^/gm, "     ")}` : ""}`);
process.exit(done.some((d) => d.code) ? 1 : 0);
