# Deploying

The result is a private GitHub repository linked to a Vercel project. Every push to `main` deploys the site, and every other branch gets its own preview address.

Do this only if the person asked for deployment in the request, or said yes in step 3.

## Before the first push

- `npm run check` and `npm run build` pass.
- `site.status` is `"preview"`. That keeps every page out of search results and says so in the footer.
- `git status` shows nothing that shouldn't leave the machine: price lists marked internal, customer details, `.env` files, the captured assets. `research/assets/`, `research/scripts/` and `research/look/` are ignored already.
- The repository name is free: `gh repo view <owner>/<project>` should say it isn't found. If it exists, stop and ask. Never push over it.

## GitHub

```
gh auth status
git add -A
git commit -m "First version of the <Company> site"
gh repo create <owner>/<project> --private --source . --push
```

`<owner>` is the team's organisation if the person named one. Otherwise it is their own account. Always private: it holds the client's brochures and your notes on them.

## Vercel

```
vercel whoami
vercel link --yes --project <project>          # add --scope <team> if there is one
vercel git connect --yes
vercel deploy --prod --yes
```

The first production deploy is done by hand, because linking happened after the push. From then on, pushing is enough. The site takes its address from Vercel by itself, so there are no environment variables to set.

If `vercel git connect` fails, Vercel's GitHub app has no access to the repository. The person has to allow it at Vercel, under the project's Settings, then Git. The site is still deployed by the last command, so say so and carry on.

Two limits of Vercel that catch teams:

- The free Hobby plan is for personal, non-commercial use. Client work needs a Pro team.
- For a private repository, the author of the commit must have access to the Vercel team, or the deployment is blocked. Check `git config user.email` against the GitHub account.

`vercel deploy` prints the deployment's own address, which may ask for a sign-in. Give people the project's address, `https://<project>.vercel.app` or what `vercel project ls` shows.

## Check the live site

```
curl -sI https://<address>/ | grep -i x-robots-tag        # noindex
BASE=https://<address> npm run look research/look-live
```

In PowerShell, set it first with `$env:BASE = "https://<address>"`. Look at the pictures. Something that worked here and fails there is nearly always the case of a file name: Windows and macOS don't mind `Plan.JPG`, and Vercel does.

If the build fails there, read it with `vercel inspect <address> --logs`, fix the cause, and push again.

## If it is a proposal

The company hasn't agreed to anything yet, and the page carries its name. Keep it a preview, send the address only to them, and don't post it. If the person wants it closed to others, turn on Deployment Protection in the Vercel project's settings. If the company says no, delete the deployment when the person asks.

## Going live, later

Only when the client has approved it in writing and the person asks for it. Never as part of the first build.

1. Close every item under "Ask the client", or get a yes to going without it.
2. Set `site.status` to `"live"` and `site.url` to the real address. Run the checks, and push.
3. Add the domain in Vercel. The DNS records are changed by whoever holds the domain: give them the exact records Vercel shows. Leave mail (MX) records alone, or the company's email stops.
4. After the change, check that five old addresses redirect, that pages no longer say noindex, and that the sitemap opens. Then submit it in Search Console.
5. Keep the old site's files until the client says otherwise.
