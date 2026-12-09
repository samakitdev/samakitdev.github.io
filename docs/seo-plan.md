# SamaKit SEO Plan

**Status:** code for all three phases is written (see "Still open"). Nothing is deployed.
**Goal:** get each tool page indexed and found in search results.

## Where we are

Done in code:
- Phase 1: descriptive paths, per-page titles and descriptions, prerendered pages, sitemap, `h1`.
- Phase 2: explanation, questions and related links under each tool (`src/config/toolContent.ts`),
  and a home page at `/`.
- Phase 3: Open Graph and Twitter tags, shared preview image, `WebApplication` structured data.

Still open:
- Deploying, and the domain (Phase 1, "Left for the owner").
- Reducing the main script (Phase 3): 380 KB, 124 KB compressed, measured on 7 Dec 2026. Mostly
  the framework and UI libraries, so there is limited gain to be had.
- Static redirect pages for the old paths: not needed, since they were never public.
- About and Privacy Policy have no text in their prerendered HTML (the app draws them), and Collage
  Maker has none because its `hideInfo` is set.

## Decide before starting

| Decision | Recommendation |
|---|---|
| Should SamaKit be public at all? | Required. A local or internal copy cannot be indexed, and this plan has no value for it. |
| Hosting | GitHub Pages; the deploy workflow already exists. |
| Domain | `samakit.dev`. It had no registry record on 7 Dec 2026; it is not yet bought. |

## Phase 1: make pages indexable

Done in code:
- `scripts/prerender.mjs` writes one HTML file per tool with its own title, description and
  canonical link, plus `sitemap.xml` and `robots.txt`.
- The deploy workflow takes the base path and site address from GitHub Pages, so no change is
  needed when the domain is added.
- `nginx.conf` serves the same files in Docker (no sitemap there, as `SITE_URL` is not set).
- The tool name is the only `h1`.

Left for the owner:
1. Push to GitHub, with Pages set to deploy from GitHub Actions.
2. Buy the domain, enter it under repository **Settings → Pages → Custom domain**, and add the
   DNS records GitHub shows. A `CNAME` file is ignored for workflow deployments.
3. Run the workflow again after adding the domain, so links and the sitemap use it.

`robots.txt` is only read at the root of a domain, so it takes effect once the custom domain is set.

**Done when:** every tool address returns HTTP 200 with its own title in the raw HTML
(check with `curl`), and the sitemap lists all tools.

## Phase 2: give pages something to rank for

1. Add a short section under each tool: what it does, how to use it, two or three common questions.
   Store the text beside the tool's metadata so it is part of the registry.
2. Add a home page at `/` that lists and links to every tool.
3. Link related tools to each other (JSON Parser ↔ JSON Compare ↔ CSV and YAML converters).
4. Say clearly on each page that data is processed in the browser and not uploaded.

**Done when:** every tool page has unique explanatory text, and each tool is reachable from `/`.

## Phase 3: polish

1. Open Graph and Twitter tags, with one shared preview image to start.
2. `WebApplication` structured data per tool.
3. Reduce the main script (380 KB, 124 KB compressed).
4. Static redirect pages for the old paths, only if they were ever shared publicly.

## Text for crawlers without JavaScript

Done in code: `scripts/prerender.mjs` writes each page's text into a `<noscript>` element after
the empty root, built by `src/utils/prerender.ts`: a tool's explanation, steps, questions and
related links; a guide's Markdown; the home page's tool lists and questions; the guides index. People
whose browser runs the app never see it. Tool pages also get `FAQPage` structured data from the same
questions. Google limited FAQ rich results in 2023, so expect little from it in Google; other
engines and AI tools may read it. Links use the base path found in the built page.

## Guides

Done in code: `src/config/guides.ts` is a registry of how-to pages (the first is
`/shrink-photo-for-email`). Each is prerendered with `Article` data, listed in the sitemap and at
`/guides`, and linked from every tool it uses. Add guides only for searches no tool page answers,
and check Search Console impressions before writing more.

## After launch

- Verify the domain in Google Search Console and submit the sitemap.
- After two to four weeks, check which pages are indexed and which searches show them.
- Improve titles and text for pages that appear but get few clicks.

## Expectations

Searches such as "JSON formatter" and "Base64 decode" are crowded. A new site should expect
months, not days. Privacy ("nothing is uploaded") is the clearest point of difference.

If analytics are ever added, they would break the current promise of no network calls at
runtime and the `connect-src 'none'` policy in `nginx.conf`. Search Console needs neither.
