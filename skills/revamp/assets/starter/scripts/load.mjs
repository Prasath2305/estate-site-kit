/** Imports a file from src/ into a plain Node script: strips its types and follows its "@/..." and "./..." imports. */
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

export const root = fileURLToPath(new URL("..", import.meta.url));
const made = new Map();
function url(file) {
  if (made.has(file)) return made.get(file);
  const text = readFileSync(file, "utf8");
  let js;
  if (file.endsWith(".json")) js = `export default ${text}`;
  else {
    js = ts.transpileModule(text, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText;
    js = js.replace(/(from\s+|import\s+)"((?:@\/|\.\.?\/)[^"]+)"/g, (_, lead, to) => {
      const base = to.startsWith("@/") ? join(root, "src", to.slice(2)) : join(dirname(file), to);
      const hit = [base, `${base}.ts`, `${base}.tsx`].find((f) => existsSync(f) && /\.\w+$/.test(f));
      if (!hit) throw new Error(`${file}: cannot find ${to}`);
      return `${lead}${JSON.stringify(url(hit))}`;
    });
  }
  const u = `data:text/javascript;base64,${Buffer.from(js).toString("base64")}`;
  made.set(file, u);
  return u;
}
export const load = (path) => import(url(join(root, path)));
