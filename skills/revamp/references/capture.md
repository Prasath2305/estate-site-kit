# Capturing the old site

`capture.mjs` follows links and the sitemap on the one address, keeps to robots.txt, and stops at 120 pages. It takes about half a minute for a site of fifty pages.

| Flag | Use |
| --- | --- |
| `--render` | Every page came back nearly empty, because the site is drawn by JavaScript. Thin pages are rendered on their own, so try without it first |
| `--max 300` | A large site where project pages were missed |
| `--no-assets` | You only want the words again |

It writes `report.md` (read first), `facts.md` (a start on the facts), `pages/*.md`, `pages.json`, `assets/` with `assets.json` saying where each file was used, and `scripts/` for code that seems to hold project data. If `facts.md` already exists, new finds go to `facts-found-again.md` and your work is left alone.

## Read, in this order

1. `report.md`. It lists broken links, repeated figures and claims that disagree. These are the places the old site can't be trusted.
2. Every project page. Count the projects in the menu, on the list page and in the sitemap. The three often differ, and the missing one may be sold out or withdrawn.
3. The brochures. Brochures are usually better than the page: they carry the plan, the approval number and the distances. Read them page by page with the Read tool's `pages`, or as pictures from `pdftoppm`.
4. `scripts/`, if there is anything in it. Plot lists and price tables often live in code and never show on a page. Check any list you find against the placeholder tests in the facts guide.
5. The pictures. Sort them into: real photographs of their land and people, architect's renders, stock pictures, and pictures with text baked in. Only the first kind is worth building on.

## Look at it as a visitor

```
agent-browser --session old set viewport 1440 900
agent-browser --session old open <address>
agent-browser --session old screenshot research/old/desktop.png
agent-browser --session old set viewport 390 844
agent-browser --session old screenshot research/old/phone.png
agent-browser --session old close
```

Take the home page, one project page and the contact page. Write three lines in PROGRESS.md: what a buyer comes for, what stands in the way, and what the site does well that should be kept.

## When it won't work

- **Blocked, or a "checking your browser" page.** Don't try to get round it. Ask the person for the brochures and an export from the client.
- **Behind a sign-in.** Leave it out.
- **Another domain holds the projects.** Capture it into a second folder, such as `research/second`, and add what you use to `research/facts.md`.
- **The site has been hacked**, with pages of casino or pharmacy text. It happens to old builders' sites. Keep none of it, and tell the person, because the client needs to know.

Customer names and phone numbers left open in a page or a form are not yours to keep. Delete them from `research/`, and tell the person.
