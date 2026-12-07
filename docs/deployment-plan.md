# SamaKit: GitHub Pages Deployment Plan

**Status:** not started (7 Dec 2026). No commits, no remote.
**Result:** SamaKit live at `https://<user>.github.io/<repo>/`, later on a custom domain.

Replace `<user>` and `<repo>` throughout.

## Decide first

| Decision | Notes |
|---|---|
| Public or private repository | GitHub Free serves Pages only from **public** repositories; private needs a paid plan. The published site is public either way. |
| Repository name | `samakit` is suggested. It is part of the address until a custom domain is set. |
| Commit email | Commits in a public repository show it. Use your `...@users.noreply.github.com` address (GitHub → Settings → Emails) to keep yours private. |

## Step 1: fix the two blockers

1. **Branch name.** The local branch is `master`, but `.github/workflows/deploy.yml` deploys only
   from `main`. Rename it in step 2.
2. **Old actions.** Every action in the workflow runs on Node 20. Update to the Node 24 versions:

   | Action | Now | Use |
   |---|---|---|
   | `actions/checkout` | v4 | v7 |
   | `actions/setup-node` | v4 | v7 |
   | `actions/configure-pages` | v5 | v6 |
   | `actions/upload-pages-artifact` | v3 | v5 |
   | `actions/deploy-pages` | v4 | v5 |

   These are major version jumps. The outputs the workflow reads still exist, but the first run
   is the real test.

## Step 2: commit

```bash
cd /mnt/sda5/localhost/tools

# Git rejects this folder until it is marked as trusted
git config --global --add safe.directory /mnt/sda5/localhost/tools

git symbolic-ref HEAD refs/heads/main            # rename the unborn branch
git config user.email "<your noreply address>"   # this repository only

npm run typecheck && npm run lint && npm test

git add -A
git status        # read the list: no node_modules, dist or .env files
git commit -m "SamaKit: initial commit"
```

## Step 3: push and enable Pages

1. On github.com, create an **empty** repository (no README, licence or `.gitignore`).
2. Push:

   ```bash
   git remote add origin git@github.com:<user>/<repo>.git
   git push -u origin main
   ```

3. In the repository, open **Settings → Pages** and set **Source** to **GitHub Actions**.
4. Open **Actions**. The first run may have failed if it started before step 3: re-run it.

## Step 4: check the live site

```bash
BASE=https://<user>.github.io/<repo>
curl -s -o /dev/null -w '%{http_code}\n' $BASE/json-parser        # 200
curl -s $BASE/json-parser | grep -o '<title>.*</title>'           # JSON Parser, Formatter ...
curl -s $BASE/sitemap.xml | grep -c '<loc>'                       # 44
```

In a browser:
- [ ] Open a tool, reload the page, and confirm it stays on that tool
- [ ] Convert a PDF (GitHub Pages does not send the security policy that Docker does)
- [ ] The canonical link follows you from page to page

If `/json-parser` does not return 200, GitHub is not serving `json-parser.html` for that address.
This is the one assumption that has not been tested.

## Step 5: custom domain (optional, can be later)

1. Buy the domain (`samakit.dev` had no registry record on 7 Dec 2026).
2. Verify it in your **account** settings → Pages, so no one else can claim it on GitHub.
3. Repository **Settings → Pages → Custom domain**: enter it and save. No `CNAME` file is needed.
4. At your DNS provider, for an apex domain, add:

   | Type | Values |
   |---|---|
   | A | `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153` |
   | AAAA | `2606:50c0:8000::153`, `2606:50c0:8001::153`, `2606:50c0:8002::153`, `2606:50c0:8003::153` |

   For `www`, add a CNAME record to `<user>.github.io`. Do not use wildcard records.
5. Wait for DNS and the certificate (up to 24 hours), then tick **Enforce HTTPS**. A `.dev` domain
   does not open at all without HTTPS.
6. **Re-run the workflow**, so the base path, canonical links and sitemap use the new address.
   Until then the site's scripts point at the old `/<repo>/` path and pages will be blank.

## Step 6: after launch

- [ ] Add the domain to Google Search Console and submit `sitemap.xml`
- [ ] Paste a link into a chat app and check the preview
- [ ] Run one tool page through Google's Rich Results Test
- [ ] Tick off `docs/untested.md`

## Everyday releases and rollback

- Every push to `main` runs type check, lint and tests, then deploys. A failure stops the deploy.
- To roll back: `git revert <commit>` and push.

## Things to know

- **Saved inputs on the default address.** All your sites under `<user>.github.io` share browser
  storage, so another of your project sites could read what SamaKit saved. A custom domain
  separates them.
- **No security policy header.** GitHub Pages cannot send the one in `nginx.conf`.
- **Licence.** A public repository without a licence file does not permit others to reuse the code.
  Add one only if you want them to.
