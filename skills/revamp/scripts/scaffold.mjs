/**
 * Copies the starter site into a new project folder.
 *   node scaffold.mjs <folder> <project-name> "<Company Name>" <old-site-address>
 * The folder may already hold research/ from capture.mjs. Anything else in it stops the copy.
 */
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const [to, name, company, old] = process.argv.slice(2);
if (!to || !/^[a-z0-9][a-z0-9-]*$/.test(name ?? "") || !company || !old) {
  console.error('Usage: node scaffold.mjs <folder> <project-name> "<Company Name>" <old-site-address>   (project name in lower case with dashes)');
  process.exit(1);
}
const starter = fileURLToPath(new URL("../assets/starter/", import.meta.url));
const dir = resolve(to);
mkdirSync(dir, { recursive: true });
const taken = readdirSync(dir).filter((f) => ![".git", "research"].includes(f));
if (taken.length) {
  console.error(`${dir} already holds ${taken.slice(0, 5).join(", ")}. Choose an empty folder, so nothing is overwritten.`);
  process.exit(1);
}
cpSync(starter, dir, { recursive: true, force: false });
// npm leaves out files called .gitignore, so it travels under another name.
if (existsSync(join(dir, "gitignore"))) renameSync(join(dir, "gitignore"), join(dir, ".gitignore"));
for (const f of ["package.json", "package-lock.json"]) {
  const j = JSON.parse(readFileSync(join(dir, f), "utf8"));
  j.name = name;
  if (j.packages?.[""]) j.packages[""].name = name;
  writeFileSync(join(dir, f), JSON.stringify(j, null, 2) + "\n");
}
for (const f of ["CLAUDE.md", "README.md", "DESIGN.md"]) {
  const at = join(dir, f);
  writeFileSync(at, readFileSync(at, "utf8").replaceAll("{{NAME}}", company).replaceAll("{{OLD_URL}}", old));
}
console.log(`Starter copied to ${dir}`);
