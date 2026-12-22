# Cloudflare

Runbook for the Cloudflare deploy (owner decision 2026-12-11: from now on
deploy on Cloudflare; nothing is deleted, `vercel.json`, `netlify.toml` and
`api/*.js` keep working). This file is not deployed (it must be in
`NOT_DEPLOYED`, `scripts/site.mjs`). Facts about Cloudflare come from its
documentation as read on 2026-12-11; items marked **to verify** were not on
a page that could be read and must be checked on a preview deploy.

## 1. What is deployed where

| Project (variable) | Default name | Serves | Source |
| --- | --- | --- | --- |
| `CF_PROJECT_SITE` | `numedialab-site` | www.numedialab.dev | the same `_site/` |
| `CF_PROJECT_STORE` | `tr4velerz-store` | tr4velerz.studio | `_store/`: `shop/` staged by `scripts/cloudflare/stage-store.mjs` |

- Both are Cloudflare Pages projects fed by direct upload
  (`wrangler pages deploy`). The store is `shop/` (the Vercel store
  project's root directory), not `_site/`: `_site/` leaves `shop/` out, so it
  would serve the Numidea site at tr4velerz.studio. `stage-store.mjs` copies
  `shop/` and turns `shop/vercel.json` into `_headers` and `_redirects`; the
  store needs no worker. The default names are placeholders; the owner's real names go in
  the repository variables (section 2).
- `_site/` is `node scripts/stage-site.mjs` followed by
  `node scripts/build-cloudflare.mjs`, which writes the worker (and its
  routing files) into it. The worker is what `vercel.json` did that Pages'
  `_headers` and `_redirects` cannot: the 3,155-character CSP (a `_headers`
  line stops at 2,000 characters), the host-based and `?lang=` redirects,
  the `/:lang(en|ar)/:path*` fallback and the API endpoints.
- `.github/workflows/cloudflare.yml` runs on a push to the trunk
  (`claude/numidea-labs-landing-c4jokc`) and by hand. It runs `check.mjs`
  and `themes-check.mjs` (the gates the Vercel and Netlify builds ran),
  stages, builds the worker and deploys both projects. The browser gates stay
  in `check.yml` and `npm run verify` ([RELEASE.md](RELEASE.md) section 3).
- Production is the push to `CF_PRODUCTION_BRANCH` (default the trunk).
  Another branch started with Actions, Cloudflare, Run workflow is a preview
  at `<branch>.<project>.pages.dev`.

## 1a. What the owner's Cloudflare account already holds (read 2026-12-13)

Read only, through the Cloudflare connector and Vercel's domain check. Nothing was changed.

| Thing | State |
| --- | --- |
| Worker `numidea-tech` | Git-connected with Workers Builds; builds every push and PR (red until `wrangler.jsonc` and its build settings are in) |
| Pages `numidea-labs-studio` | production branch `main` (the retired ancestor); does not answer publicly from the cloud session |
| Pages `tr4velerz-shop` | production branch `main`; custom domains tr4velerz.studio and www.tr4velerz.studio |
| Pages `buds-2a-dz-preview` | earbuds preview |
| Pages `alliancetravel34` | the client's site, on Cloudflare too |
| `numedialab-site`, `tr4velerz-store` | do not exist (the workflow's placeholder names) |

- **tr4velerz.studio is already on Cloudflare**: its nameservers are Cloudflare's and it answers from Cloudflare addresses; Vercel marks the domain misconfigured. Its live store (six doors, with « La Classe ») is **not** in any branch of this repository, so its source is outside the repo. The store deploy is therefore opt-in (`CF_DEPLOY_STORE=true`), so as not to replace it with `shop/`.
- **www.numedialab.dev** resolves to Cloudflare addresses but Vercel still validates it over HTTP: Cloudflare proxies it to Vercel. The cutover is a DNS record change in the Cloudflare zone.

## 1b. The Workers variant (wrangler.jsonc)

The owner's account already has a **Workers** project, `numidea-tech`, connected to this repository with
Workers Builds; it builds every push and pull request. `wrangler.jsonc` lets that project deploy the same
`_site/_worker.js` on Workers static assets (`run_worker_first` skips the folders `_routes.json` excludes;
`build-cloudflare.mjs` stops when the two differ, and writes `_site/.assetsignore`). Its build settings are
in the header of `wrangler.jsonc`. Checked with `wrangler deploy --dry-run` only. Pages and Workers are two
pipelines for one site: keep one (owner's call) and remove the other.

## 2. Secrets and variables (names only, never values)

**GitHub Actions secrets** (Settings, Secrets and variables, Actions):

- `CLOUDFLARE_API_TOKEN`: an account API token, custom, with only
  Account, Cloudflare Pages, Edit. No DNS or domain permission.
- `CLOUDFLARE_ACCOUNT_ID`: the account id (dashboard, any zone's Overview).

The workflow stops with an error naming the missing one; it never skips.

**GitHub Actions variables** (not secret):

- `CF_PROJECT_SITE`, `CF_PROJECT_STORE`: the two project names.
- `CF_PRODUCTION_BRANCH`: the branch that deploys production. It must equal
  the Pages project's production branch, or the deploy lands as a preview.

**Cloudflare project secrets** (per project, so set them on both; names
taken from `api/*.js`; set the preview environment too, in the dashboard,
Settings, Variables and Secrets, Production and Preview tabs):

| Name | Kind | Read by |
| --- | --- | --- |
| `PAYPAL_CLIENT_ID` | secret | `pay.js`, `pay-hook.js` |
| `PAYPAL_CLIENT_SECRET` | secret | `pay.js`, `pay-hook.js` |
| `PAY_LINK_SECRET` | secret | `pay.js` |
| `PAYPAL_WEBHOOK_ID` | secret | `pay-hook.js` |
| `ANTHROPIC_API_KEY` | secret | `yasser.js` |
| `PAYPAL_ENV` | plain variable | `pay.js`, `pay-hook.js` |

`api/*.js` may read other plain variables with defaults (for example
`PAYPAL_PROVEN`, `PAYPAL_ME`); `grep -ho "process.env\.[A-Z_]*" api/*.js`
is the list of record. With `wrangler pages secret put <NAME> --project-name
<project>` the value goes to production only; use the dashboard for preview.
Set a secret before the deploy that needs it. The PayPal webhook is tied to
one URL: a Cloudflare hostname needs its own webhook (a new
`PAYPAL_WEBHOOK_ID`) or the existing one re-pointed; do it in the sandbox
first.

## 3. One-time steps (owner, in the dashboard)

1. **Find out what exists** (section 4, step 1), then create what is missing:
   `wrangler pages project create <name> --production-branch=<branch>`,
   once per project. Pages projects and Workers projects are different
   products: `wrangler pages deploy` cannot update a Workers project.
2. **Production branch** = `CF_PRODUCTION_BRANCH`. Set it at creation
   (`--production-branch`); whether the dashboard can change it later for a
   direct-upload project is **to verify** (the Update Project API can).
3. **Compatibility**: flags `nodejs_compat` and
   `nodejs_compat_populate_process_env`, date `2026-12-01` or later, on both
   environments of both projects (Settings, Runtime). `node:crypto` in the
   payment handlers needs the first; reading `process.env.*` unchanged needs
   the second. If the build writes a `wrangler.toml` with
   `pages_build_output_dir`, that file becomes the source of truth and the
   dashboard's plain variables are ignored: keep one place, not both.
4. **Plan**: the Free plan gives a Worker 10 ms of CPU per request, which
   the assistant's streaming endpoint (`yasser.js`) may exceed (unmeasured).
   Workers Paid is the safe choice for these projects. All HTML goes through
   the worker (the CSP is set there), so the Free plan's daily request cap
   counts every page view. **To verify** against the current limits page.
5. **Secrets and variables**: sections 2 (GitHub and both projects).
6. **Custom domains**, from each project's Custom domains tab, before any
   DNS edit (a hand-made CNAME first gives a 522):
   - www.numedialab.dev on the site project, tr4velerz.studio on the store
     project. A subdomain can be a CNAME to `<project>.pages.dev`; an apex
     domain must be a zone on the same Cloudflare account (nameservers moved).
   - Do not cut over until section 6 passes on `<project>.pages.dev`.
     `BASE` (`scripts/site.mjs`) stays the canonical host, so nothing in the
     pages changes with the host.
7. **Rate limit**: the Vercel Firewall rule on `/api/pay` becomes a
   Cloudflare WAF Rate Limiting rule on the same path. The counters inside
   the handlers are per isolate (section 8) and are not a substitute.
8. **Payments allowed origin**: the handlers accept only listed origins
   (`www.numedialab.dev`, `numedialab.dev`, `numidea-tech-*.vercel.app`,
   localhost). The `pages.dev` hostnames of both projects, and the store's own
   host if it calls `/api/pay`, must be added to that list, or the endpoint
   answers 403 `origin` on Cloudflare. Owner to confirm whether the store
   uses `/api/pay`.

## 4. Catching up with the first instance

An instance already exists, deployed by another tool with wrangler direct
upload. It is not visible from this repository. To adopt it instead of
creating two new projects:

1. `npx wrangler@4.173.1 pages project list` (or the dashboard, Workers and
   Pages). Note, for each project: name, whether it is Pages or Workers,
   production branch, compatibility date and flags, custom domains, and the
   secret names (`wrangler pages secret list --project-name <name>`).
2. If it is Pages: set `CF_PROJECT_SITE` and `CF_PROJECT_STORE` to its name(s)
   and `CF_PRODUCTION_BRANCH` to its production branch. Compare its
   compatibility settings with section 3 and its secrets with section 2.
   Its current deployment stays what it is until the first deploy from this
   workflow; list its deployments first (`wrangler pages deployment list
   --project-name <name>`) so a known-good one can be restored.
3. If it is a Workers project with static assets: it cannot be updated by
   this workflow. Either create the two Pages projects and move the domains
   after section 6 passes, or ask for a Workers variant of this workflow.
4. Run the workflow from a branch that is not production first (a preview),
   and run section 6 against the preview address.

## 5. Where to look

`wrangler pages project list --json`, the dashboard (Workers and Pages),
and `wrangler pages deployment list --project-name <name>`. Run wrangler
from npm with `npx`; do not add it to `package.json`.

## 5a. Monday numbers: visits and the five events (2026-12-21)

**Visits** come from Cloudflare Web Analytics, which the owner turned on for the zone numedialab.dev on 2026-12-11
(automatic setup: Cloudflare's edge adds the beacon to every HTML answer, cookieless, no consent card needed). It read
zero from 2026-12-13 because each page's own Content-Security-Policy refused the beacon's script host. Since this
change, `https://static.cloudflareinsights.com` is in script-src on the pages (scripts/lib/csp.mjs `CF_INSIGHTS`, held
by scripts/lib/csp-floor.mjs); the beacon reports to the site's own `/cdn-cgi/rum/`, which `'self'` covers. Read it in
the dashboard: Analytics & Logs → Web Analytics → numedialab.dev.

**Five events.** Web Analytics has no custom events, so the pages POST them to the Worker's `/api/ev`
(scripts/cloudflare/events.mjs), which writes one data point each to Workers Analytics Engine, dataset
`numidea_events` (binding `EVENTS` in wrangler.jsonc; free plan: 100,000 writes and 10,000 queries a day):

| event (blob1) | when | what (blob2) | where it fires |
| --- | --- | --- | --- |
| chat | the first message sent to Yasser on a page | page kind | assets/cast/chat.js |
| quote | the contact form sends a quote | estimator, apercu, brief, message | assets/app.js |
| episode | an episode is finished | episode id | hub/episode.js |
| card | a Saison card earned (test passed at 2/3, first time) | book-mission | hub/lesson.js |
| order | an order sent on WhatsApp from the Comptoir | wa-<payment route> | comptoir/comptoir.js |

blob3 = page path, blob4 = page language, blob5 = country (two letters). No address, cookie, user agent or id. The same
five also go to GA4 as `numidea_<event>` through `numideaTrack` (consent-gated there). Only the live host and the
Worker's workers.dev previews send to `/api/ev`; a Pages deploy without the binding answers 204 and writes nothing.

The weekly query (SQL API, `POST /accounts/<account>/analytics_engine/sql`, body as text):

```sql
SELECT blob1 AS event, blob2 AS what, SUM(_sample_interval) AS n
FROM numidea_events
WHERE timestamp > NOW() - INTERVAL '7' DAY
GROUP BY event, what
ORDER BY event, n DESC
```

Visits for the same week: GraphQL `rumPageloadEventsAdaptiveGroups` with `siteTag` of numedialab.dev
(7c6cfa2c094f40a0a18a0f023c30c344), `count` grouped by `date`.

## 6. After a deploy: checks

Replace `$H` with the project's address (`https://<project>.pages.dev`, or
`<branch>.<project>.pages.dev` for a preview) and run:

```sh
H=https://numedialab-site.pages.dev
# headers: the security group and the long CSP on a page
curl -sI "$H/" | grep -iE '^(content-security-policy|strict-transport|x-content-type|referrer-policy|permissions-policy|x-frame)'
curl -sI "$H/" | grep -i '^content-security-policy' | wc -c        # about 3,155 + name: not cut short
# the embed carries its own, shorter policy
curl -sI "$H/workspacehq/embed/" | grep -i '^content-security-policy'
# caching on static assets (one asset path from the page's HTML)
curl -sI "$H/assets/<a-file>" | grep -i '^cache-control'
# trailing slash (vercel.json has trailingSlash:true): expect a 308 to /tarifs/
curl -sI "$H/tarifs" | head -5
# query redirects (hub, ?lang=)
curl -sI "$H/hub/?lang=en" | head -5
# the fallback: /en/<path> serves <path> when no /en/ page exists
curl -sI "$H/en/carte/" | head -3                                   # 200, from /carte/ (no /en/carte/ file)
# host redirects (vercel.json): the project's own address does not redirect;
# the old Vercel address, once it points here, goes to https://www.numedialab.dev
# the API
curl -si "$H/api/pay" | head -1                                      # GET: 200, {ready, env} (a PUT or DELETE gives 405)
curl -si -X POST "$H/api/pay" -H 'content-type: application/json' -d '{}' | head -1   # not 2xx: the origin check or the body check answers first (api/pay.js)
curl -si -X POST "$H/api/csp-report" -H 'content-type: application/csp-report' -d '{"csp-report":{"document-uri":"https://example.com/","violated-directive":"script-src"}}' | head -1   # 204 ('{}' is not a report: 400)
# 404 page
curl -si "$H/no-such-page/" | head -1                                # 404
```

Compare each answer with the same request on the live Vercel address.
Two things the documentation leaves open and a preview must settle
(**to verify**): what `/foo` answers when only `foo/index.html` exists (the
trailing-slash result), and whether the worker's retry of a stripped
`/:lang/` path behaves as the Vercel rewrite does. After a production
deploy, read the stamp: `curl -s https://www.numedialab.dev/ | grep -o
'?v=[0-9]\{12\}' | head -1` against `grep -o '?v=[0-9]\{12\}' index.html | head -1`.
With the PayPal sandbox, create and capture one order through the Cloudflare
address before the domain moves.

## 7. Rollback

- **Dashboard** (the only documented way): the project, Deployments, the
  menu of an earlier successful production deployment, Rollback to this
  deployment. Previews cannot be targets, and deployments older than 30 days
  are deleted except the 100 most recent and the current one.
- **Redeploy a known-good commit** (works from here): Actions, Cloudflare,
  Run workflow, choose the production branch after resetting it to that
  commit by revert-and-push ([RELEASE.md](RELEASE.md) section 4A). The
  workflow deploys the head of the branch it is run on.
- **Back to Vercel**: the Vercel projects are untouched and still deploy
  from the trunk. Point the domain's DNS back (section 3, step 6 reversed).
  This is the fastest undo of a whole cutover.

## 8. Known caveat: rate limits are per isolate

`api/pay.js` (8 per 10 minutes per visitor) and `api/yasser.js` (8 per
minute and 60 per day per visitor, 1,500 per day overall) count in memory.
On Vercel that was weak (warm lambdas); on Cloudflare it is weaker: many
isolates in many locations, none shared, started and evicted freely, so a
visitor can reach several and the counters reset on eviction. The overall
1,500 becomes one cap per isolate. The real ceilings are outside the
process: the spend limit in the model provider's console, PayPal's request
id that deduplicates an order, and a WAF Rate Limiting rule (section 3, step
7). A shared counter (a Durable Object or a rate limit binding behind the
same functions) is a later change, not part of this port. The visitor
address comes from `cf-connecting-ip`: the worker overwrites
`x-forwarded-for` and `x-real-ip` with it, because the client can append to
the first.

## 9. What is not in this repository

Cloudflare account access, the first instance's name and type, the two
custom domains, the PayPal webhook registration and every secret value. Only
the owner can set them.
