# SamaKit: Traffic Growth Plan

**Status:** word counter, image resizer and compressor, and HEIC to JPG are deployed on samakit.com (7 Dec 2026).
Phase 0 is not done. The table below describes the site before these tools.
**Goal:** more visits from search, by adding tools people look for outside software development.

## Where we are

| Measure | Value |
|---|---|
| Tools | 43 (32 developer and data tools, 11 PDF tools) |
| Pages in the sitemap | 46 |
| Image tools | None, apart from Images to PDF and PDF to Images |
| Search traffic | Not known yet. Google Search Console is the source to use |

## Search demand

| Search phrase | US searches a month | Median Domain Rating, page one | Lowest on page one | Source |
|---|---|---|---|---|
| word counter | 1,220,000 | 64 | 4 | [linkdr](https://linkdr.com/keyword/word+counter) |
| image resizer | 201,000 | 74 | 5 | [linkdr](https://linkdr.com/keyword/image+resizer) |
| compress pdf | 135,000 | 81 | 51 | [linkdr](https://linkdr.com/keyword/compress+pdf) |

Domain Rating (0 to 100) measures how many strong sites link to a domain. A higher number on page
one means it is harder to get there. A new site starts near zero.

**Read these with care**
- They are third-party estimates for the US only, and the pages do not name their data source.
- The compress pdf figures date from 21 Jul 2026. The other two pages show no date.
- No figures were found for: image compressor, HEIC to JPG, PNG to JPG, WebP to JPG, JPG to PDF,
  rotate PDF, delete or extract PDF pages, PDF to Word, merge PDF and JSON formatter.
- A high volume is not our traffic. Without ranking on page one, expect very few of these visits.

## Size of the category

| Site | Estimated visits a month (Oct 2026, Semrush) |
|---|---|
| iLovePDF | 303 million |
| iLoveIMG | 40 million |
| TinyPNG | 3.9 million |

Taken from web search summaries of third-party pages, such as
[this one](https://everstood.com/teardowns/tinypng), without opening them to confirm. Trackers
disagree with each other, so use these for scale only.

## Order of work

| Phase | Work | Evidence | Effort |
|---|---|---|---|
| 0 | Measure, and put page text into the built HTML | Needed to judge the rest | Small |
| 1 | Word counter | Highest volume found, weakest page one of the three | Small |
| 1 | Image resizer and compressor | 201,000 searches; one tool can cover both | Small to medium |
| 2 | JPG, PNG and WebP converter | No figures. Reuses the image code | Small |
| 2 | Separate pages: Rotate, Delete and Extract PDF pages | No figures. Reuses existing PDF code | Small |
| 3 | Compress PDF | 135,000 searches, but the hardest page one | Medium |
| 3 | HEIC to JPG | No figures. Needs a new decoder library | Medium |

Compress PDF was first in the earlier suggestion. These figures move it later.

## Phase 0: measure first

1. In Search Console, confirm `sitemap.xml` is submitted and note how many pages are indexed.
2. Check the missing phrases in Google Keyword Planner and add the numbers above. Reorder phases
   2 and 3 if they show something larger.
3. Write each tool's `about`, steps and questions into its prerendered HTML
   (`src/utils/prerender.ts`). Today only the title, description and tags are there.

No analytics script is added: the privacy policy says there is none.

## Phases 1 to 3: notes for building

Every tool follows the SEO checklist in `AGENTS.md`, keeps logic in `src/utils/` with a test, and
processes files in the browser.

| Tool | Notes |
|---|---|
| Word counter | Words, characters, sentences and reading time |
| Image resizer and compressor | New "Images" category. Browser canvas; show size before and after. PNG shrinks little this way |
| Format converter | Test WebP output in Safari |
| PDF page pages | Each needs its own screen focus and text, not a copy of Organize PDF |
| Compress PDF | Recompresses images, so text-only files barely shrink. Say so on the page |
| HEIC to JPG | Load the decoder only on this page. Check it against the policy in `nginx.conf` |

Also set the structured data category per tool: it is `DeveloperApplication` for every page now.

Aim each page at a specific phrase too, such as "resize image without uploading". These are
likely easier to rank for, though no figures were checked.

## Review

Four weeks after each phase, read Search Console for each new page:

| Question | If no |
|---|---|
| Is it indexed? | Check the sitemap and links to it |
| Does it appear in searches? | Improve the title and text; target a narrower phrase |
| Do people click it? | Rewrite the title and description |

Build more in the area whose pages appear most. No visit targets are set until there is a first
month of real data.
