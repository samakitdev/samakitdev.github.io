# SamaKit: Sponsor Cards Plan

**Status:** built, switched off (7 Dec 2026). `SPONSORS_ENABLED` in `src/config/sponsors.ts` is `false`.
**Result:** self-hosted sponsor cards on the home page and on tool pages. With the flag off, the
site looks as it did before.

## Rules

- No sponsor scripts, tracking pixels or remote images. The policy in `nginx.conf` stays as it is.
- Cards sit under a visible "Featured sponsors" or "Sponsored" heading.
- Links use `rel="sponsored noopener"` and open in a new tab.
- No card sits beside or inside a tool's input and output area.

## Decide first

| Decision | Recommendation |
|---|---|
| How a sponsor contacts you | `SPONSOR_CONTACT_URL` is set to the repository's GitHub issues, which are public. A form or a dedicated address would keep enquiries private. |
| Cards per page | Four featured at most (one row on a wide home page), plus four slim "Sponsored" cards on the home page. |
| Hosting terms | Read GitHub Pages' current terms before selling a card. Move to another static host if they do not allow it. |

The code can be built before any of these are settled, because the flag is off.

## Step 1: data and logic

`src/config/sponsors.ts`

```ts
export interface Sponsor {
  id: string
  name: string
  text: string    // one line, 80 characters at most
  url: string     // https only; may carry ?ref=samakit
  logo: string    // imported from src/assets/sponsors/
  until?: string  // last day shown, YYYY-MM-DD
}

export const sponsors: Sponsor[] = []
```

Importing the logo lets Vite apply the base path, which differs between GitHub Pages and Docker.

`src/utils/sponsors.ts`: `activeSponsors(list, today)` drops expired entries and returns four at most.

## Step 2: component

`src/components/SponsorCards.tsx`
- Returns nothing when the flag is off.
- Shows the logo, name and text under a "Featured sponsors" heading, with an "Advertise here" link.
- On the home page, unsold places show as dashed "Your product here" cards (one on narrow screens).
- On tool pages, only sold cards show.
- Gives the logo a fixed size, so the page does not shift while it loads.

## Step 3: placement

| File | Where |
|---|---|
| `src/components/Home.tsx` | Featured cards directly below the search box. Slim cards (`sideSponsors`) at the top right from 1280px, below the featured cards on narrower screens. Both hidden while searching. |
| `src/components/ToolInfo.tsx` | After the "About" paragraphs, outside the tool itself. |

## Step 4: tests

`tests/sponsors.test.ts`
- An expired sponsor is dropped, and one ending today is kept.
- No more than four are returned.
- Every configured entry has a unique `id`, an `https` link, text within the limit and a valid date.

Then run `npx tsc --noEmit`, `npm run lint` and `npm test`.

## Step 5: check in the browser

Add a temporary sample entry, then remove it.

- [ ] Card appears on the home page and a tool page, in light and dark themes
- [ ] Narrow screen: nothing overflows
- [ ] Network tab: no requests to the sponsor's domain before a click
- [ ] With the flag off, both pages look as before

## Adding a sponsor later

1. Put the logo in `src/assets/sponsors/`.
2. Add one entry to `sponsors` or `sideSponsors` in `src/config/sponsors.ts`, with `until` set to the end of the paid period.
3. Set `SPONSORS_ENABLED` to `true` in the same file, if it is not already.
4. Run the tests and push.

An expired card disappears by the visitor's clock, without a new release.

## Not included

- Click or view counting. Sponsors count visits on their side using the `?ref=samakit` tag.
- Payments and invoicing, which happen outside the site.
