# PDF Tools Plan

> Mark as `[x]` when implemented.

All run in the browser, with no uploads and no network calls. Each needs the usual SEO entry,
content and tests (see `AGENTS.md`).

- [x] **Merge PDF** — combine files in a chosen order
- [x] **Split PDF** — extract pages, split by ranges or into single pages
- [x] **Organize PDF** — rotate, reorder and delete pages
- [x] **Images to PDF** — one image to a page
- [x] **PDF to Images** — PNG or JPG at a chosen resolution
- [ ] **PDF Unlocker** — save an unprotected copy of a PDF whose password you know; no password
  guessing or recovery (`@cantoo/pdf-lib`)

Notes:

- `@cantoo/pdf-lib` is the maintained fork of `pdf-lib` (MIT).
- The unlocker needs a test that the saved copy opens without a password, using files encrypted
  with RC4, AES-128 and AES-256.
- Never persist the PDF password or the file contents.
