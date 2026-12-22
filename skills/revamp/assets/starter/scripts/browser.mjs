/** A thin wrapper on the agent-browser command line tool. Install it with: npm i -g agent-browser && agent-browser install */
import { execFileSync } from "node:child_process";

const win = process.platform === "win32";
const open = new Set();
/** A browser left open goes on drawing the 3D scene and slows everything after it, so close it however the script ends. */
const tidy = () => {
  for (const s of open) try { execFileSync("agent-browser", ["--session", s, "close"], { shell: win, stdio: "ignore", timeout: 10000 }); } catch {}
  open.clear();
};
process.on("exit", tidy);
for (const s of ["SIGINT", "SIGTERM", "SIGBREAK"]) process.on(s, () => process.exit(1));

/** `init` is a file of script to run in every page before its own. `still` asks pages for reduced motion. */
export function browser(session, { init, still } = {}) {
  open.add(session);
  let started = false;
  // The first command starts a background process that keeps hold of whatever it was given to write to,
  // so `open` gets nothing. With a pipe, Node would wait on it until the timeout.
  const run = (args, input, quiet = false) =>
    execFileSync("agent-browser", ["--session", session, ...args].map((a) => (win && /[\s&?=()]/.test(a) ? `"${a}"` : a)), { shell: win, input, encoding: "utf8", timeout: 60000, stdio: quiet ? "ignore" : ["pipe", "pipe", "pipe"] });
  const js = (code) => {
    const out = run(["eval", "--stdin"], code).trim();
    try {
      return JSON.parse(out);
    } catch {
      return out;
    }
  };
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  return {
    js,
    sleep,
    shot: (file, full = false) => run(["screenshot", ...(full ? ["--full"] : []), file]),
    /** The first page in a new session is slow or aborts if it is a heavy one, so start on a blank page at the right size. */
    async open(url, w, h) {
      if (!started) {
        run([...(init ? ["--init-script", init] : []), "open", "about:blank"], undefined, true);
        if (still) run(["set", "media", "light", "reduced-motion"]);
      }
      started = true;
      if (w) run(["set", "viewport", String(w), String(h)]);
      try {
        run(["open", url], undefined, true);
      } catch {
        await sleep(1000);
        run(["open", url], undefined, true);
      }
    },
    /** Waits for something on the page to be true. */
    async until(code, ms = 40000) {
      for (const end = Date.now() + ms; Date.now() < end; await sleep(400)) if (js(`!!(${code})`) === true) return true;
      return false;
    },
    /** Scrolls a story to its place `t`, as set in film.ts or story.ts. */
    async to(t) {
      js(`(()=>{const s=document.getElementById("walk");window.scrollTo(0,s.offsetTop+(s.offsetHeight-innerHeight)*${t}/(+s.dataset.end||7))})()`);
      await sleep(3200);
    },
    close() {
      try {
        run(["close"]);
        open.delete(session);
      } catch {}
    },
  };
}
/** True once the 3D scene has faded in over its poster. */
export const READY = `document.querySelector("#walk canvas") && [...document.querySelectorAll("#walk img")].some((i) => i.className.includes("opacity-0"))`;
