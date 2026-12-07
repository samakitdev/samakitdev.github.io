# SamaKit: GitHub Pages Deployment

**Status:** live (7 Dec 2026) at <https://samakitdev.github.io/>.
**Repository:** [`samakitdev/samakitdev.github.io`](https://github.com/samakitdev/samakitdev.github.io),
public, branch `main`.

## How it is set up

- A repository named `<user>.github.io` is served at the root address, so there is no base path.
- **Settings → Pages → Source** must be **GitHub Actions**. With **Deploy from a branch**, GitHub
  publishes the source files as they are: the home page is blank and tool pages return 404.
- `.github/workflows/deploy.yml` reads the site address and base path from GitHub, so a rename or
  a custom domain needs no code change, only a new run.

## Releases and rollback

- Every push to `main` runs type check, lint and tests, then deploys. A failure stops the deploy.
- To roll back: `git revert <commit>` and push.

## Check the live site

```bash
BASE=https://samakitdev.github.io
curl -s -o /dev/null -w '%{http_code}\n' $BASE/json-parser        # 200
curl -s $BASE/json-parser | grep -o '<title>.*</title>'           # JSON Parser, Formatter ...
curl -s $BASE/sitemap.xml | grep -o '<loc>' | wc -l               # 44
```

## Still to do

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
- [ ] Add the site to Google Search Console and submit `sitemap.xml`
- [ ] Paste a link into a chat app and check the preview
- [ ] Run one tool page through Google's Rich Results Test
- [ ] Tick off `docs/untested.md`

## Custom domain (optional)

1. Buy the domain (`samakit.dev` had no registry record on 7 Dec 2026).
2. Verify it in your **account** settings → Pages, so no one else can claim it on GitHub.
3. Repository **Settings → Pages → Custom domain**: enter it and save. No `CNAME` file is needed.
4. At your DNS provider, for an apex domain, add:

   | Type | Values |
   |---|---|
   | A | `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153` |
   | AAAA | `2606:50c0:8000::153`, `2606:50c0:8001::153`, `2606:50c0:8002::153`, `2606:50c0:8003::153` |

   For `www`, add a CNAME record to `samakitdev.github.io`. Do not use wildcard records.
5. Wait for DNS and the certificate (up to 24 hours), then tick **Enforce HTTPS**. A `.dev` domain
   does not open at all without HTTPS.
6. **Re-run the workflow**, so canonical links and the sitemap use the new address.
7. In Search Console, add the new domain and submit its `sitemap.xml`.

## Things to know

- **Saved inputs.** Every Pages site on this account is served from `samakitdev.github.io` and
  shares browser storage, so another project site could read what SamaKit saved. A custom domain
  separates them.
- **No security policy header.** GitHub Pages cannot send the one in `nginx.conf`.
- **Licence.** A public repository without a licence file does not permit others to reuse the code.
  Add one only if you want them to.
