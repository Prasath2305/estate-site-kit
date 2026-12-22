/**
 * Checks that this machine has what the build needs, and says how to get what's missing.
 *   node preflight.mjs
 * Exits 1 if something the site can't be built or deployed without is missing. Changes nothing.
 */
import { execFile } from "node:child_process";

const win = process.platform === "win32", mac = process.platform === "darwin";
const pick = (w, m, l) => (win ? w : mac ? m : l);
const run = (cmd) =>
  new Promise((done) => {
    const [shell, args] = win ? ["cmd", ["/d", "/s", "/c", cmd]] : ["sh", ["-c", cmd]];
    const child = execFile(shell, args, { timeout: 25000, windowsHide: true }, (e, out, err) => done({ ok: !e, text: `${out}${err}`.trim() }));
    child.stdin.end(); // so that a tool that asks a question gives up instead of waiting
  });
const python = win ? "python" : "python3";

const [major, minor] = process.versions.node.split(".").map(Number);
const checks = [
  ["Node.js 20.9 or later", "must", async () => ({ ok: major > 20 || (major === 20 && minor >= 9), text: process.version }), "Install the LTS version from https://nodejs.org"],
  ["git", "must", () => run("git --version"), "Install from https://git-scm.com"],
  ["git name and email", "must", async () => { const a = await run("git config user.name"), b = await run("git config user.email"); return { ok: !!(a.ok && a.text && b.ok && b.text), text: "set" }; }, 'git config --global user.name "Your Name", then git config --global user.email "the email on your GitHub account"'],
  ["GitHub CLI", "deploy", () => run("gh --version"), pick("winget install GitHub.cli", "brew install gh", "See https://cli.github.com")],
  ["GitHub sign-in", "deploy", () => run("gh auth status"), "gh auth login"],
  ["Vercel CLI", "deploy", () => run("vercel --version"), "npm i -g vercel"],
  ["Vercel sign-in", "deploy", () => run("vercel whoami --non-interactive"), "vercel login"],
  ["agent-browser", "must", () => run("agent-browser --version"), "npm i -g agent-browser, then agent-browser install"],
  ["Python", "plans", () => run(`${python} --version`), "Install from https://python.org"],
  ["PyMuPDF, OpenCV and NumPy", "plans", () => run(`${python} -c "import fitz, cv2, numpy"`), `${python} -m pip install pymupdf opencv-python-headless numpy`],
  ["pdftoppm", "plans", () => run("pdftoppm -v"), pick("winget install oschwartz10612.Poppler", "brew install poppler", "sudo apt install poppler-utils")],
];
const why = { must: "needed to build", deploy: "needed to deploy", plans: "needed to trace layout plans" };

const results = await Promise.all(checks.map(async ([name, kind, test, fix]) => ({ name, kind, fix, ...(await test()) })));
for (const r of results) console.log(r.ok ? `  ok       ${r.name}` : `  missing  ${r.name}, ${why[r.kind]}\n           ${r.fix}`);
const gone = results.filter((r) => !r.ok);
console.log(gone.length ? `\n${gone.length} to fix.` : "\nReady.");
process.exit(gone.some((r) => r.kind !== "plans") ? 1 : 0);
