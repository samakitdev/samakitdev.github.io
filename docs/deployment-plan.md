# SamaKit: GitHub Pages Deployment

**Status:** live (7 Dec 2026) at <https://samakit.com/>. `samakitdev.github.io` redirects there.
**Repository:** [`samakitdev/samakitdev.github.io`](https://github.com/samakitdev/samakitdev.github.io),
public, branch `main`.

## How it is set up

- The custom domain is set in **Settings → Pages → Custom domain**. No `CNAME` file is needed.
- DNS: `samakit.com` and `www.samakit.com` point to GitHub Pages.
- `public/google9eecc070257d3248.html` verifies the site for Google Search Console. Keep it:
  Google rechecks it.
- **Settings → Pages → Source** must be **GitHub Actions**. With **Deploy from a branch**, GitHub
  publishes the source files as they are: the home page is blank and tool pages return 404.
- `.github/workflows/deploy.yml` reads the site address and base path from GitHub, so a rename or
  a custom domain needs no code change, only a new run.

## Releases and rollback

- Every push to `main` runs type check, lint and tests, then deploys. A failure stops the deploy.
- To roll back: `git revert <commit>` and push.

## Check the live site

```bash
BASE=https://samakit.com
curl -s -o /dev/null -w '%{http_code}\n' $BASE/json-parser        # 200
curl -s $BASE/json-parser | grep -o '<title>.*</title>'           # JSON Parser, Formatter ...
curl -s $BASE/sitemap.xml | grep -o '<loc>' | wc -l               # 44
```

## Still to do

- [ ] **Fix `https://www.samakit.com`.** The certificate does not cover `www` yet (7 Dec 2026). If it
      still fails after a day, remove the custom domain in **Settings → Pages** and enter it again.
- [ ] Verify the domain in your **account** settings → Pages, if not done, so no one else can claim
      it on GitHub
- [ ] **Update the workflow's actions.** They run on Node 20. These are major version jumps, so
      watch the first run.

  | Action | Now | Use |
  |---|---|---|
  | `actions/checkout` | v4 | v7 |
  | `actions/setup-node` | v4 | v7 |
  | `actions/configure-pages` | v5 | v6 |
  | `actions/upload-pages-artifact` | v3 | v5 |
  | `actions/deploy-pages` | v4 | v5 |

- [ ] Convert a PDF on the live site (GitHub Pages does not send the security policy that Docker does)
- [ ] Check that the canonical link follows you from page to page
- [ ] Add `samakit.com` to Google Search Console and submit `https://samakit.com/sitemap.xml`
- [ ] Paste a link into a chat app and check the preview
- [ ] Run one tool page through Google's Rich Results Test
- [ ] Tick off `docs/untested.md`

## Things to know

- **Saved inputs.** The custom domain gives SamaKit its own browser storage. Anything saved on the
  `github.io` address does not carry over.
- **No security policy header.** GitHub Pages cannot send the one in `nginx.conf`.
- **Licence.** A public repository without a licence file does not permit others to reuse the code.
  Add one only if you want them to.
