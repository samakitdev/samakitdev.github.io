# Feature Ideas

> Suggestions for new features. Mark as `[x]` when implemented.

## JSON Comparator

- [x] **Show only differences** — hide unchanged keys from the tree view
- [x] **Expand all / Collapse all** — toggle entire tree at once
- [x] **Search/filter within tree** — highlight matching keys across both panels
- [x] **Copy diff paths** — copy all changed/added key paths to clipboard as a list
- [x] **Download diff report** — export comparison results as JSON or text
- [x] **Ignore array order** — treat `[a,b]` and `[b,a]` as equal
- [x] **Ignore specific paths** — filter out noise keys (e.g., `metadata.timestamp`)
- [x] **Case-insensitive string compare** — toggle for string value comparison
- [x] **Paste from Parser** — quick-fill a panel with JSON from the Parser tab
- [x] **Line numbers** — show line numbers in the tree view
- [x] **Drag & drop** — drag `.json` files onto the panels instead of clicking Upload
- [x] **Character / line count** — display JSON size stats per panel

## Tooling

- [x] **CSV ↔ JSON** — convert CSV tables to JSON arrays and back

## Planned Tools

- [x] **Regex Tester** — test patterns with flags, real-time match highlighting, capture groups
- [x] **Password Generator** — configurable length/characters, strength meter, bulk generate
- [x] **HTML Entity Encoder / Decoder** — encode/decode `&`, `<`, `>`, `"` and all HTML entities
- [x] **URL Encoder / Decoder** — encode/decode URLs, parse query strings into key-value table
- [x] **Number Base Converter** — hex, binary, decimal, octal conversion
- [x] **JWT Decoder** — decode JWT header/payload, inspect claims, verify signature
- [x] **Diff Checker** — side-by-side plain text diff (unlike JSON-specific Comparator)
- [x] **Color Converter** — HEX ↔ RGB ↔ HSL with preview swatch
- [x] **Cron Expression Explainer** — plain-English schedule and next run times

## Developer Tool Ideas

In suggested order of priority:

- [x] **JSON to TypeScript** — turn a sample JSON response into types (effort: medium)
- [x] **Certificate Decoder** — show a PEM certificate's names, expiry and issuer (effort: medium to large)
- [x] **cURL Converter** — turn a cURL command into `fetch` or Python code (effort: medium to large)
- [x] **SQL Formatter** — tidy long queries; likely needs a library (effort: medium)
- [x] **IP / CIDR Calculator** — show a subnet's range, mask and host count (effort: small)

Small ones that can be built together (the number base, HTML entity and color tools are under Planned Tools):

- [x] **Case Converter** — camelCase, snake_case, kebab-case
- [x] **chmod Calculator** — convert between permission checkboxes, octal and symbolic forms

Larger options:

- [x] **JSON Schema Validator** — check a JSON document against a schema
- [x] **XML Formatter** — format and check XML
- [x] **Markdown Preview** — render Markdown as you type
- [x] **QR Code Generator** — make a QR code from text or a URL
