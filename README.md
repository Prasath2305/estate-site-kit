# Estate site kit

Give Claude Code the address of a real estate company's website. It reads the old site, checks the facts, designs a new one for that company, puts the layout plans into a 3D estate that visitors can walk through, tests it and deploys it.

```
/estate:revamp https://current-site.com
```

## Set up, once on each machine

1. **Install the tools.** [Node.js](https://nodejs.org) (LTS), [git](https://git-scm.com), [Python](https://python.org) and [Claude Code](https://code.claude.com). Then:

   ```
   npm i -g vercel agent-browser
   agent-browser install
   python -m pip install pymupdf opencv-python-headless numpy
   ```

   | | Windows | Mac |
   | --- | --- | --- |
   | GitHub CLI | `winget install GitHub.cli` | `brew install gh` |
   | Reads PDFs | `winget install oschwartz10612.Poppler` | `brew install poppler` |

   On a Mac, write `python3` for `python`.

2. **Sign in.**

   ```
   gh auth login
   vercel login
   ```

3. **Install the kit.** From GitHub, if you have access to its repository:

   ```
   claude plugin marketplace add Prasath2305/estate-site-kit
   claude plugin install estate@estate-site-kit
   ```

   Or from a copy of this folder, with its path in place of `Prasath2305/estate-site-kit`, such as `./estate-site-kit`.

4. **Check the machine.** In a copy of this folder, `node skills/revamp/scripts/preflight.mjs` lists anything missing and how to get it. The skill runs it as well.

## Build a site

```
mkdir green-acres
cd green-acres
claude --model opus
```

Then paste a prompt from [PROMPTS.md](PROMPTS.md). The short one is two lines.

It asks its questions once, after it has read the old site. Answer them and leave it to work. If the session stops for any reason, open Claude Code in the same folder and say: *Read PROGRESS.md and carry on.*

What helps most is what the old site doesn't have: layout plans as PDF, a dated list of which plots are open, and real photographs. Without a plan a project gets a full page, but no 3D plot map.

## Before you send it to a client

- Open it on your own phone, not only in the pictures.
- Pick three plots, and compare number, size and facing with the plan.
- Read every price and approval number against `research/facts.md`.
- Send one test message through the visit form, and tell the client first: it goes to their real WhatsApp.
- Put it beside our last two sites. If they look like sisters, use the prompt for that.

## Opus only

The skill asks for Opus, and every site it makes carries `.claude/settings.json` that allows no other model in that project. That stops mistakes, but a person can still edit the file. To enforce it for the whole team, an admin puts the same three lines (`model`, `availableModels`, `enforceAvailableModels`) into Claude Code's managed settings.

## What's inside

| | |
| --- | --- |
| [skills/revamp/SKILL.md](skills/revamp/SKILL.md) | The ten steps |
| [skills/revamp/references/](skills/revamp/references/) | A guide for each step: capturing, facts, direction, data, home page, testing, deploying, handing over |
| [skills/revamp/scripts/](skills/revamp/scripts/) | Checks the machine, reads the old site, copies the starter |
| [skills/revamp/assets/starter/](skills/revamp/assets/starter/) | The Next.js site with the 3D engine, a made-up company, and its own checks |
| [starter/CLAUDE.md](skills/revamp/assets/starter/CLAUDE.md) | The rules that go into every site: truth about land, design, 3D, shipping |
| [PROMPTS.md](PROMPTS.md) | What to paste |

## Improve it

When a build teaches you something, put it in the guide for that step, and fix the starter if the fault was there. Raise `version` in `.claude-plugin/plugin.json`, or nobody gets the change. The team updates with:

```
claude plugin marketplace update estate-site-kit
claude plugin update estate@estate-site-kit
```

Keep every client's words, plans, photographs and gate models out of the starter.

The textures are from Poly Haven (CC0). Models are built with Sculta (GPL-3.0), which runs only while building and is not part of any site.
