# Parked: not yet tested

Parked on 7 Dec 2026. These changes pass the type check, lint and unit tests where tests exist,
but the behaviour below has not been exercised. Tick an item once it has been checked.

## Needs a build (`docker compose up -d --build`)

- [x] `npm run build` with the new prerender step (Docker build, 7 Dec 2026)
- [x] Tool pages from that build show their own title in the raw HTML
- [x] PDF conversion under the production security policy (CSP)

## Needs a GitHub Pages deploy

- [x] The workflow runs, including `actions/configure-pages` (7 Dec 2026)
- [x] `/json-parser` returns 200 without `.html`
- [x] Canonical links and `sitemap.xml` use the right address on `samakitdev.github.io`
- [x] The same after the custom domain, `samakit.com`, was set
- [x] Opening a tool page directly under the real site address

## Needs a browser

- [x] Main headings, tab title and description after the latest SEO changes
- [ ] Canonical link updating between pages (needs a build with `SITE_URL`)
- [ ] RSA signing and verifying (ECDSA and HMAC have unit tests)
- [x] DOCX conversion, in and out
- [ ] Base64 image mode
- [ ] Bcrypt verify mode
- [ ] Upload buttons in JSON Parser, JSON Comparator, CSV and YAML tools
- [ ] Download and copy buttons
- [ ] Loading screen during a real slow load, and in light mode
- [ ] The error screen when a tool crashes

## Added with SEO phases 2 and 3

- [x] A full build with the home page and sharing tags (Docker build, 7 Dec 2026)
- [ ] Link preview on a real chat or social app (needs a deploy)
- [ ] Structured data in Google's Rich Results Test (needs a deploy)
- [ ] Home page and explanations in light mode

## Needs another machine

- [ ] Opening the app over plain HTTP: the "secure connection" notice, UUID generation and copying

## Markdown Preview and QR Code Generator

- [ ] A downloaded PNG or SVG code scanned with a phone
- [ ] Markdown upload, Copy HTML and Download
- [ ] Both pages in a production build (the Docker security policy), and in light mode

## The 12 developer tools and JSON Comparator additions

- [ ] A production build: all pages under the Docker security policy, and in the sitemap
- [ ] Upload and download buttons on the new pages; a binary `.der` certificate
- [ ] Generated `fetch` and Python code actually run
- [ ] Comparator: Copy paths and From Parser buttons, and dragging a file from the desktop
- [ ] New pages in light mode and at phone width

## PDF tools

- [ ] A production build: the decoder files in `dist/pdfjs/`, and rendering under the Docker security policy
- [ ] Real-world files: large PDFs, scans using JBIG2 or JPEG 2000, non-Latin fonts
- [ ] Opening a downloaded PDF or ZIP in another viewer
- [ ] A rotated phone photo (EXIF) in Images to PDF
- [ ] Phone width and light mode

## Sign, Fill Form, Watermark and Page Numbers

- [ ] Real-world forms: government and tax PDFs, XFA forms, unusual field names
- [ ] Drawing a signature with a finger or pen on a touch screen
- [ ] An uploaded signature photo with "Remove the white background", and an image watermark
- [ ] Output opened in other PDF viewers, especially a flattened form
- [ ] A production build under the Docker security policy, phone width and light mode
- [ ] The typed-signature font loading in a production build
