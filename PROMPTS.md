# Prompts

Open Claude Code in an empty folder named after the client, with `claude --model opus`. Paste one of these. Replace everything in `[brackets]`, and delete the lines you don't need.

If you copied the skill into `~/.claude/skills` and didn't install the plugin, write `/revamp` in place of `/estate:revamp`.

## Short

```
/estate:revamp [https://current-site.com]

Build the whole site and deploy it: a private GitHub repository under [owner], then Vercel under [team].
```

That is enough. The skill has the rest. The long one is worth the two minutes when you know the client.

## Full

```
/estate:revamp [https://current-site.com]

Use this link and revamp the whole site with this skill. Take it all the way from reading the old
site to a deployed new one.

The client
- Company: [name, and how they say it in a sentence]
- Where they build: [towns, and the main road or rail line]
- What they sell: [plots / villas / flats], mostly to [who buys]
- Have they asked for this? [Yes, they know / No, it is a proposal, keep it private to us and them]

What I can give you
- Layout plans and brochures: [folder path, or "only what is on the site"]
- Plot status and prices: [file path and the date they gave it, or "none, so show ask"]
- Logo and photographs: [folder path, or "use the site's"]

What it should feel like
- [Three plain words, such as: calm, coastal, exact]
- They like: [a site, a building, a material, or "don't know"]
- They dislike: [what is wrong with the current site]
- Must keep: [anything on the old site that has to stay]
- It must not look like: [links to other sites we built with this kit]

3D
- Put these projects in 3D first: [names, or "whichever has the best plan"]
- Home page: [an idea, or "you choose, from what is true of this company"]

Deploying
- You may create a private GitHub repository at [owner]/[project-name] and push to it.
- You may create a Vercel project named [project-name] under [team] and deploy it to its vercel.app
  address, as a preview hidden from search engines.
- Don't touch the client's domain, DNS, hosting or old site.

How to work
- Ask me everything in one go after you have read the old site, then carry on without me. If I don't
  answer, take the safe choice and write it in PROGRESS.md.
- Never invent a plot, size, price, status, approval, distance, review or person. Leave it out and
  put it on the list for the client.
- Look at every page on a desktop and a phone before you call it done, and fix what you see.
- Finish with the live address, what is missing, and the five things to ask the client first.
```

### Filled in, as an example

The company is made up.

```
/estate:revamp https://greenacres.example

Use this link and revamp the whole site with this skill. Take it all the way from reading the old
site to a deployed new one.

The client
- Company: Green Acres Promoters, "Green Acres" in a sentence
- Where they build: Hosur and Bagalur, along the Bagalur road
- What they sell: plots, mostly to families who work in Electronic City
- Have they asked for this? Yes, they know

What I can give you
- Layout plans and brochures: D:\clients\green-acres\plans
- Plot status and prices: D:\clients\green-acres\status.xlsx, given on 4 January
- Logo and photographs: use the site's

What it should feel like
- Cool, open, honest
- They like: old survey maps
- They dislike: the pop-ups and the red banner
- Must keep: the Kannada name under the logo

3D
- Put these projects in 3D first: Lake View Phase 2, then whichever has the best plan
- Home page: you choose, from what is true of this company

Deploying
- You may create a private GitHub repository at our-team/green-acres and push to it.
- You may create a Vercel project named green-acres under our-team and deploy it to its vercel.app
  address, as a preview hidden from search engines.
- Don't touch the client's domain, DNS, hosting or old site.
```

## Afterwards

Run these in the project folder. The project carries its own rules, so they can be short.

**Carry on after a break**

```
Read PROGRESS.md and carry on from the first step that isn't done.
```

**Add a layout**

```
Put [project] into 3D. The plan is [path], page [n]. Plot status is in [file], given on [date].
Compare the model with the plan from straight above before you finish, then push.
```

**Update which plots are open**

```
Here is the new status list for [project]: [file], given on [date]. Update plots.json and layouts.json
together, change the snapshot date, tell me which plots changed, and push.
```

**It looks too much like our last site**

```
Compare this site with [link] and [link]. Read DESIGN.md, then change the story, the camera, the
land and the page layout of the home page until someone who knows those two would not connect them.
Show me the direction in DESIGN.md before you build it.
```

**The client has sent comments**

```
Here are the client's comments: [paste]. Do each one. Where one would put something on the site that
isn't true or has no source, don't do it, and tell me what to ask them. Work on a branch and give me
its preview address.
```

**Go live**

```
The client approved the site in writing on [date]. Follow the "Going live" part of the deploy guide.
The domain is [domain], and [person] holds the DNS. Give me the exact records to send them, and tell
me before you change status to live.
```
