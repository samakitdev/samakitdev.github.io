# Agent Instructions — SamaKit

## Type checking
When verifying code changes, only run `npx tsc --noEmit` — do not run a full build.
`npm test` (Vitest) and `npm run lint` (ESLint) are quick and also fine to run.

## App Architecture

### Stack
- **Vite + React 19 + TypeScript**
- **Tailwind CSS** + **shadcn/ui** (Radix primitives)
- **React Router v7** — routes auto-registered from tool config
- **lucide-react** — icons
- **Docker** — multi-stage build (Node build → Nginx serve)

### Project structure
```
tools/
├── src/
│   ├── App.tsx               # Router setup — one route per tool, each in an ErrorBoundary
│   ├── main.tsx              # Entry point (BrowserRouter, basename from Vite's base)
│   ├── config/tools.ts       # ★ Tool registry — add new tools here
│   ├── components/           # Layout, Sidebar, Topbar, one component per tool, ui/ (shadcn)
│   ├── hooks/                # useJsonParser, useJsonDiff
│   ├── utils/                # Pure tool logic (csv, differ, uuid, base64, …) — tested
│   ├── lib/                  # Shared helpers: clipboard, files, persistFilter, cn()
│   └── store/                # Redux + redux-persist slices
├── tests/                    # Vitest tests for utils/ and lib/
├── .github/workflows/        # Type check, lint, test, then deploy to GitHub Pages
├── Dockerfile                # Multi-stage: node:22 → nginx:1.27
├── docker-compose.yml        # Runs on port 5000
└── nginx.conf                # SPA fallback, CSP, .mjs MIME type, gzip
```

### Conventions
- Put tool logic in `src/utils/` and add a test; components only handle UI.
- Use `copyText` (`@/lib/clipboard`) and `downloadText` / `takeFile` (`@/lib/files`).
- `crypto.subtle` is missing on plain-HTTP origins: show `<SecureContextNotice />`.
- A new persisted input must also be listed in `src/lib/persistFilter.ts`, so the
  "Saving inputs" toggle and the size limit apply to it.

### How routing works
1. `src/config/tools.ts` exports an array `ToolConfig[]` with `{ id, category, label, icon, path, component }`
2. `App.tsx` maps over `tools[]` to auto-generate `<Route>` elements
3. `Sidebar.tsx` maps over `tools[]` to render nav links
4. `/` is the home page (`Home.tsx`); the catch-all `*` route redirects to it
5. Components are lazy-loaded via `React.lazy()` for code splitting

### SEO (required for every page)
Every page must have its own SEO title and meta description.
- Set `seoTitle` and `description` on its entry in `src/config/tools.ts`; `Layout.tsx` applies them.
- `seoTitle`: say what the page does in the words people search for. 60 characters at most;
  ` | SamaKit` is added for you.
- `description`: 50–160 characters, true to what the tool actually does.
- Both must be unique across pages. `tests/seo.test.ts` checks these limits.
- A page added outside the tool registry must set its own title and description.
- The page's name is its only `h1`.
- `scripts/prerender.mjs` runs after the build and writes one HTML file per registry tool,
  plus `sitemap.xml` and `robots.txt` when `SITE_URL` is set.

### SEO checklist for a new tool (all phases)
A new tool is not finished until it meets every phase of `docs/seo-plan.md`. The site-wide support
exists: you add the registry entry and the content, and the rest follows.

Phase 1 — indexable
- [ ] Descriptive, hyphenated `path`
- [ ] `seoTitle` and `description` (rules above)
- [ ] The tool name is the only `h1`
- [ ] The prerender step writes its page, and it appears in `sitemap.xml`

Phase 2 — something to rank for
- [ ] An entry in `src/config/toolContent.ts` under the tool's id: `about`, `steps` and two or
      three `faqs`, unique to the tool and true to its code (`ToolInfo.tsx` shows it)
- [ ] One question and answer for the home page in `src/config/toolQuestions.ts`
- [ ] `related` ids, and add this tool to each of those tools' `related`
- [ ] `savesInput` if it persists what the user types
- [ ] The home page lists it automatically. `ToolInfo` says data is not uploaded: if the tool
      sends data anywhere, change that text

Phase 3 — polish
- [ ] Nothing to add for Open Graph, Twitter tags, structured data (including `FAQPage` from your
      `faqs`) or the text for crawlers without scripts: `scripts/prerender.mjs` writes them from
      the registry and `toolContent.ts`, with the shared image `public/og-image.png`
- [ ] Heavy libraries are imported only when needed, so the main script does not grow
- [ ] If a path is renamed, set `oldPath` so the old address redirects

### Guides (how-to pages)
Written guides live beside the tools and are listed at `/guides`.
1. Register it in `src/config/guides.ts` with `seoTitle` (60 max), `description` (50–160),
   `label`, a hyphenated `path`, `published` (YYYY-MM-DD) and `toolIds`.
2. Write its text in `src/content/guides/<id>.md`, named after the id. Plain Markdown: start with
   a paragraph, then `##` headings (the guide's `label` is the `h1`, so use no `#`). Link to the site
   with `[label](/path)`. Raw HTML and images are shown as text; the test checks every link goes
   to a real page and that each tool in `toolIds` is linked.
3. Done: there is no component to write. `GuidePage` draws it, and the route, prerendered page,
   sitemap entry, `Article` data and a "Guides" link under each listed tool are automatic.
Only write a guide for a search that no tool page already answers, and keep it true to the code.

### How to add a new tool

1. **Create the component** in `src/components/YourTool.tsx`
2. **Register it** in `src/config/tools.ts`:
   ```ts
   import { FileType } from 'lucide-react' // pick an icon

   // Add to the tools array:
   {
     id: 'your-tool',
     category: 'Developer utilities', // one of `categories`; groups the home page
     seoTitle: 'What The Tool Does',
     description: 'One or two plain sentences, 50 to 160 characters, about this page.',
     label: 'Your Tool Name',
     icon: FileType,
     path: '/your-tool-name', // descriptive, hyphenated: it is the public URL
     component: lazy(() => import('@/components/YourTool')),
   }
   ```
3. Done — sidebar nav + route are auto-registered.

### How to persist data with Redux

Each tool that needs persistence follows this pattern:

1. **Create input slice** in `src/store/slices/yourToolInputSlice.ts`:
   ```ts
   import { createSlice, type PayloadAction } from '@reduxjs/toolkit'

   interface YourToolInputState { text: string }
   const initialState: YourToolInputState = { text: '' }
   const slice = createSlice({
     name: 'yourToolInput',
     initialState,
     reducers: { setYourToolInput(state, action: PayloadAction<string>) { state.text = action.payload } },
   })
   export const { setYourToolInput } = slice.actions
   export default slice.reducer
   ```

2. **Create UI slice** in `src/store/slices/yourToolUiSlice.ts` (for view mode, options, etc.):
   ```ts
   import { createSlice, type PayloadAction } from '@reduxjs/toolkit'
   // Similar pattern — name, initialState with options, reducers to update them
   ```

3. **Register both** in `src/store/index.ts`:
   - Import the reducers
   - Add them to `combineReducers`
   - Add them to the `whitelist` array

4. **Use in component**:
   ```tsx
   import { useSelector, useDispatch } from 'react-redux'
   import { setYourToolInput } from '@/store/slices/yourToolInputSlice'
   import type { RootState } from '@/store'

   const dispatch = useDispatch()
   const persistedInput = useSelector((state: RootState) => state.yourToolInput.text)
   const [input, setInput] = useState(persistedInput)
   // On change: setInput(newValue); dispatch(setYourToolInput(newValue))
   ```

### Dev workflow
```bash
npm run dev       # → http://localhost:5173 (hot reload)
```

### Docker
```bash
docker compose up -d   # → http://localhost:5000
docker compose down
```

### No backend / fully offline
All processing runs client-side. Zero network calls at runtime.
