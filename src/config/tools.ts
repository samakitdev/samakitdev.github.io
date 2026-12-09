import { Braces, GitBranch, Scan, FileText, Fingerprint, KeyRound, Pen, Hash, Table, Timer, ShieldCheck, Globe, ArrowLeftRight, TicketCheck, Regex, FileDiff, Lock, CalendarClock, NotebookPen, QrCode, Ampersand, Binary, Palette, CaseSensitive, FileLock2, Network, FileType2, FileBadge, Terminal, Database, FileCheck2, CodeXml, Combine, Scissors, LayoutGrid, ImagePlus, FileImage, LockOpen, LockKeyhole, PenLine, TextCursorInput, Stamp, ListOrdered, WholeWord, Scaling, Images, FileCode2, Image, Crop, Grid2x2, Laugh, type LucideIcon } from 'lucide-react'
import { lazy } from 'react'

/** Home page groups, in the order they are shown. */
export const categories = [
  'PDF and documents',
  'Images',
  'JSON and data',
  'Encoding and conversion',
  'Security',
  'Text',
  'Developer utilities',
] as const

/** The "Start with" row on the home page; the first one is highlighted. */
export const featuredIds = ['pdf-merge', 'pdf-split', 'pdf-sign', 'images-to-pdf', 'parser', 'diff', 'base64', 'jwt']

export interface ToolConfig {
  id: string
  category: (typeof categories)[number]
  /** Browser tab and search result title, without the app name. 60 characters at most. */
  seoTitle: string
  /** Meta description: what the page does, in 50 to 160 characters. */
  description: string
  label: string
  icon: LucideIcon
  path: string
  /** Earlier address, redirected to `path` so bookmarks keep working. */
  oldPath?: string
  component: React.LazyExoticComponent<React.ComponentType>
}

/** The home page lists every tool; it is not itself a tool. */
export const homePage = {
  path: '/',
  seoTitle: 'Developer Tools That Run in Your Browser',
  description:
    'Free tools to edit PDFs, resize images, count words, format JSON, convert files and generate keys, in your browser.',
}

/** Pages of text, linked from the sidebar and the home page. */
export const infoPages = [
  {
    path: '/about',
    label: 'About',
    seoTitle: 'About: Free Developer, PDF and Image Tools',
    description:
      'What SamaKit is, which developer, PDF and image tools it has, how it works in your browser and how to report a problem.',
  },
  {
    path: '/guides',
    label: 'Guides',
    seoTitle: 'Guides: How to Edit Photos, PDFs and Files',
    description:
      'Short how-to guides for everyday jobs, such as making a photo small enough to email. They use SamaKit tools that run in your browser.',
  },
  {
    path: '/privacy-policy',
    label: 'Privacy Policy',
    seoTitle: 'Privacy Policy',
    description:
      'What SamaKit saves in your browser, what its host logs and how to delete saved data. Your files and text are not uploaded.',
  },
]

export const tools: ToolConfig[] = [
  {
    id: 'parser',
    category: 'JSON and data',
    seoTitle: 'JSON Parser, Formatter and Validator',
    description:
      'Validate, format, minify and explore JSON in your browser. Find syntax errors, browse a tree view and query values by path.',
    label: 'JSON Parser',
    icon: Braces,
    path: '/json-parser',
    oldPath: '/parser',
    component: lazy(() => import('@/components/JsonParser')),
  },
  {
    id: 'diff',
    category: 'JSON and data',
    seoTitle: 'JSON Compare: Diff Two JSON Documents',
    description:
      'Compare two JSON documents side by side. See added, removed and changed values, ignore letter case and download a diff report.',
    label: 'JSON Comparator',
    icon: GitBranch,
    path: '/json-compare',
    oldPath: '/diff',
    component: lazy(() => import('@/components/JsonComparator')),
  },
  {
    id: 'base64',
    category: 'Encoding and conversion',
    seoTitle: 'Base64 Encoder and Decoder',
    description:
      'Encode text or images to Base64 and decode it back, with full Unicode support. Everything runs in your browser.',
    label: 'Base64',
    icon: Scan,
    path: '/base64-encoder-decoder',
    oldPath: '/base64',
    component: lazy(() => import('@/components/Base64Tool')),
  },
  {
    id: 'doc-converter',
    category: 'PDF and documents',
    seoTitle: 'Document Converter: PDF, DOCX, TXT, HTML',
    description:
      'Convert the text of PDF, DOCX, TXT and HTML files into another of these formats. Files are processed in your browser.',
    label: 'Doc Converter',
    icon: FileText,
    path: '/document-converter',
    oldPath: '/doc-converter',
    component: lazy(() => import('@/components/DocConverter')),
  },
  {
    id: 'uuid',
    category: 'Developer utilities',
    seoTitle: 'UUID Generator: v4 and v7',
    description:
      'Generate UUID v4, time-ordered UUID v7 or nil UUIDs in bulk, in upper or lower case, and copy them in one click.',
    label: 'UUID Generator',
    icon: Fingerprint,
    path: '/uuid-generator',
    oldPath: '/uuid',
    component: lazy(() => import('@/components/UUIDGenerator')),
  },
  {
    id: 'keys',
    category: 'Security',
    seoTitle: 'RSA, ECDSA and HMAC Key Generator',
    description:
      'Generate RSA and ECDSA key pairs in PEM format, or HMAC secrets in Base64 and hex. Keys are created in your browser.',
    label: 'Key Generator',
    icon: KeyRound,
    path: '/key-generator',
    oldPath: '/keys',
    component: lazy(() => import('@/components/KeyGenerator')),
  },
  {
    id: 'signature',
    category: 'Security',
    seoTitle: 'Sign and Verify: RSA, ECDSA, HMAC',
    description:
      'Create and verify digital signatures with RSA, ECDSA or HMAC keys. Your keys and messages are processed in your browser.',
    label: 'Signature Tool',
    icon: Pen,
    path: '/signature-generator-verifier',
    oldPath: '/signature',
    component: lazy(() => import('@/components/SignatureTool')),
  },
  {
    id: 'jwt',
    category: 'Security',
    seoTitle: 'JWT Decoder and Signature Verifier',
    description:
      'Decode a JSON Web Token, check its expiry and verify HS, RS, PS or ES signatures. Your token never leaves your browser.',
    label: 'JWT Decoder',
    icon: TicketCheck,
    path: '/jwt-decoder',
    component: lazy(() => import('@/components/JwtDecoder')),
  },
  {
    id: 'hash',
    category: 'Security',
    seoTitle: 'SHA Hash Generator: SHA-1 to SHA-512',
    description:
      'Compute SHA-1, SHA-256, SHA-384 and SHA-512 hashes of text or files and check them against a published checksum.',
    label: 'Hash Generator',
    icon: Hash,
    path: '/sha-hash-generator',
    oldPath: '/hash',
    component: lazy(() => import('@/components/HashGenerator')),
  },
  {
    id: 'json-csv',
    category: 'JSON and data',
    seoTitle: 'CSV to JSON and JSON to CSV Converter',
    description:
      'Convert CSV to JSON and JSON to CSV, keeping leading zeros and multi-line fields intact. Runs in your browser.',
    label: 'CSV ↔ JSON',
    icon: Table,
    path: '/csv-json-converter',
    oldPath: '/json-csv',
    component: lazy(() => import('@/components/JsonToCsv')),
  },
  {
    id: 'timestamp',
    category: 'Encoding and conversion',
    seoTitle: 'Unix Timestamp Converter',
    description:
      'Convert Unix seconds, milliseconds and ISO 8601 dates into readable times across common time zones.',
    label: 'Timestamp Converter',
    icon: Timer,
    path: '/unix-timestamp-converter',
    oldPath: '/timestamp',
    component: lazy(() => import('@/components/TimestampConverter')),
  },
  {
    id: 'bcrypt',
    category: 'Security',
    seoTitle: 'Bcrypt Hash Generator and Verifier',
    description:
      'Hash passwords with bcrypt at a chosen cost and check a password against an existing hash, all in your browser.',
    label: 'Bcrypt',
    icon: ShieldCheck,
    path: '/bcrypt-hash-generator',
    oldPath: '/bcrypt',
    component: lazy(() => import('@/components/BcryptTool')),
  },
  {
    id: 'url',
    category: 'Encoding and conversion',
    seoTitle: 'URL Encoder and Decoder',
    description:
      'Encode and decode URL components and break a query string into readable parameters, directly in your browser.',
    label: 'URL Encoder',
    icon: Globe,
    path: '/url-encoder-decoder',
    oldPath: '/url',
    component: lazy(() => import('@/components/UrlTool')),
  },
  {
    id: 'yaml-json',
    category: 'JSON and data',
    seoTitle: 'YAML to JSON and JSON to YAML Converter',
    description:
      'Convert YAML to JSON and JSON to YAML, including anchors and merge keys. Runs entirely in your browser.',
    label: 'YAML ↔ JSON',
    icon: ArrowLeftRight,
    path: '/yaml-json-converter',
    oldPath: '/yaml-json',
    component: lazy(() => import('@/components/YamlJsonTool')),
  },
  {
    id: 'regex',
    category: 'Text',
    seoTitle: 'Regex Tester for JavaScript Regular Expressions',
    description:
      'Test JavaScript regular expressions with live highlighting, capture groups and replacement, directly in your browser.',
    label: 'Regex Tester',
    icon: Regex,
    path: '/regex-tester',
    component: lazy(() => import('@/components/RegexTester')),
  },
  {
    id: 'text-diff',
    category: 'Text',
    seoTitle: 'Text Compare: Online Diff Checker',
    description:
      'Compare two texts line by line, see added and removed lines, ignore spacing or case and download the result.',
    label: 'Text Diff',
    icon: FileDiff,
    path: '/text-diff',
    component: lazy(() => import('@/components/TextDiff')),
  },
  {
    id: 'password',
    category: 'Security',
    seoTitle: 'Random Password Generator',
    description:
      'Generate strong random passwords with the length and characters you choose. They are created in your browser.',
    label: 'Password Generator',
    icon: Lock,
    path: '/password-generator',
    component: lazy(() => import('@/components/PasswordGenerator')),
  },
  {
    id: 'cron',
    category: 'Developer utilities',
    seoTitle: 'Cron Expression Explainer and Next Run Times',
    description:
      'Translate a cron expression into plain English and list the next times it runs, in local time or UTC.',
    label: 'Cron Explainer',
    icon: CalendarClock,
    path: '/cron-expression-explainer',
    component: lazy(() => import('@/components/CronExplainer')),
  },
  {
    id: 'markdown',
    category: 'Text',
    seoTitle: 'Markdown Preview and Markdown to HTML',
    description:
      'Write Markdown and see it rendered as you type, then copy or download the HTML. Your text stays in your browser.',
    label: 'Markdown Preview',
    icon: NotebookPen,
    path: '/markdown-preview',
    component: lazy(() => import('@/components/MarkdownPreview')),
  },
  {
    id: 'qr',
    category: 'Developer utilities',
    seoTitle: 'QR Code Generator: PNG and SVG',
    description:
      'Make a QR code from a link or any text and download it as PNG or SVG. It is created in your browser and does not expire.',
    label: 'QR Code Generator',
    icon: QrCode,
    path: '/qr-code-generator',
    component: lazy(() => import('@/components/QrCodeGenerator')),
  },
  {
    id: 'html-entities',
    category: 'Encoding and conversion',
    seoTitle: 'HTML Entity Encoder and Decoder',
    description:
      'Encode characters as HTML entities and decode named or numeric entities back to text, in your browser.',
    label: 'HTML Entities',
    icon: Ampersand,
    path: '/html-entity-encoder-decoder',
    component: lazy(() => import('@/components/HtmlEntityTool')),
  },
  {
    id: 'number-base',
    category: 'Encoding and conversion',
    seoTitle: 'Number Base Converter: Binary, Hex, Decimal',
    description:
      'Convert whole numbers of any size between binary, octal, decimal, hexadecimal and other bases from 2 to 36.',
    label: 'Number Bases',
    icon: Binary,
    path: '/number-base-converter',
    component: lazy(() => import('@/components/NumberBaseConverter')),
  },
  {
    id: 'color',
    category: 'Encoding and conversion',
    seoTitle: 'Color Converter: HEX, RGB and HSL',
    description:
      'Convert colours between HEX, RGB and HSL, including transparency, with a live preview swatch and colour picker.',
    label: 'Color Converter',
    icon: Palette,
    path: '/color-converter',
    component: lazy(() => import('@/components/ColorConverter')),
  },
  {
    id: 'case',
    category: 'Text',
    seoTitle: 'Case Converter: camelCase, snake_case, kebab',
    description:
      'Convert text to camelCase, PascalCase, snake_case, CONSTANT_CASE, kebab-case, Title Case or Sentence case.',
    label: 'Case Converter',
    icon: CaseSensitive,
    path: '/case-converter',
    component: lazy(() => import('@/components/CaseConverter')),
  },
  {
    id: 'chmod',
    category: 'Developer utilities',
    seoTitle: 'chmod Calculator: Unix File Permissions',
    description:
      'Convert Unix file permissions between checkboxes, octal such as 755 and symbolic form such as rwxr-xr-x.',
    label: 'chmod Calculator',
    icon: FileLock2,
    path: '/chmod-calculator',
    component: lazy(() => import('@/components/ChmodCalculator')),
  },
  {
    id: 'cidr',
    category: 'Developer utilities',
    seoTitle: 'IP Subnet Calculator for IPv4 and IPv6 CIDR',
    description:
      'Find the network, mask, broadcast address, host range and host count of an IPv4 or IPv6 CIDR block.',
    label: 'IP / CIDR',
    icon: Network,
    path: '/ip-cidr-calculator',
    component: lazy(() => import('@/components/CidrCalculator')),
  },
  {
    id: 'json-ts',
    category: 'JSON and data',
    seoTitle: 'JSON to TypeScript Interface Generator',
    description:
      'Generate TypeScript interfaces from a sample of JSON, with optional properties and union types. Runs in your browser.',
    label: 'JSON to TypeScript',
    icon: FileType2,
    path: '/json-to-typescript',
    component: lazy(() => import('@/components/JsonToTypeScript')),
  },
  {
    id: 'certificate',
    category: 'Security',
    seoTitle: 'SSL Certificate Decoder for PEM and DER',
    description:
      'Decode an X.509 certificate to see its subject, issuer, expiry, alternative names, key type and fingerprints.',
    label: 'Certificate Decoder',
    icon: FileBadge,
    path: '/certificate-decoder',
    component: lazy(() => import('@/components/CertificateDecoder')),
  },
  {
    id: 'curl',
    category: 'Developer utilities',
    seoTitle: 'cURL to fetch and Python requests Converter',
    description:
      'Convert a cURL command into JavaScript fetch or Python requests code. The command is not run or sent anywhere.',
    label: 'cURL Converter',
    icon: Terminal,
    path: '/curl-converter',
    component: lazy(() => import('@/components/CurlConverter')),
  },
  {
    id: 'sql',
    category: 'JSON and data',
    seoTitle: 'SQL Formatter and Query Beautifier',
    description:
      'Format SQL queries for PostgreSQL, MySQL, SQLite, SQL Server and other dialects, directly in your browser.',
    label: 'SQL Formatter',
    icon: Database,
    path: '/sql-formatter',
    component: lazy(() => import('@/components/SqlFormatter')),
  },
  {
    id: 'json-schema',
    category: 'JSON and data',
    seoTitle: 'JSON Schema Validator Online',
    description:
      'Validate a JSON document against a JSON Schema, draft 4 to 2020-12, and list every problem with its path.',
    label: 'JSON Schema',
    icon: FileCheck2,
    path: '/json-schema-validator',
    component: lazy(() => import('@/components/JsonSchemaValidator')),
  },
  {
    id: 'xml',
    category: 'JSON and data',
    seoTitle: 'XML Formatter, Minifier and Validator',
    description:
      'Format or minify XML and find syntax errors in your browser. Text content and comments are kept as they are.',
    label: 'XML Formatter',
    icon: CodeXml,
    path: '/xml-formatter',
    component: lazy(() => import('@/components/XmlFormatter')),
  },
  {
    id: 'pdf-merge',
    category: 'PDF and documents',
    seoTitle: 'Merge PDF Files in Your Browser',
    description:
      'Combine several PDF files into one, in the order you choose. The files are processed in your browser and not uploaded.',
    label: 'Merge PDF',
    icon: Combine,
    path: '/merge-pdf',
    component: lazy(() => import('@/components/PdfMerge')),
  },
  {
    id: 'pdf-split',
    category: 'PDF and documents',
    seoTitle: 'Split PDF and Extract Pages',
    description:
      'Extract chosen pages from a PDF, or split it by page ranges or into single pages. Your file stays in your browser.',
    label: 'Split PDF',
    icon: Scissors,
    path: '/split-pdf',
    component: lazy(() => import('@/components/PdfSplit')),
  },
  {
    id: 'pdf-organize',
    category: 'PDF and documents',
    seoTitle: 'Rotate, Reorder and Delete PDF Pages',
    description:
      'Rotate, reorder and delete the pages of a PDF with previews, then download the new file. Nothing is uploaded.',
    label: 'Organize PDF',
    icon: LayoutGrid,
    path: '/organize-pdf',
    component: lazy(() => import('@/components/PdfOrganize')),
  },
  {
    id: 'images-to-pdf',
    category: 'PDF and documents',
    seoTitle: 'JPG and PNG to PDF Converter',
    description:
      'Turn JPG, PNG and other images into a PDF, one image to a page, with A4, Letter or image-sized pages.',
    label: 'Images to PDF',
    icon: ImagePlus,
    path: '/images-to-pdf',
    component: lazy(() => import('@/components/ImagesToPdf')),
  },
  {
    id: 'pdf-to-images',
    category: 'PDF and documents',
    seoTitle: 'PDF to PNG and JPG Converter',
    description:
      'Save PDF pages as PNG or JPG images at 72, 150 or 300 DPI. Pages are drawn in your browser and not uploaded.',
    label: 'PDF to Images',
    icon: FileImage,
    path: '/pdf-to-images',
    component: lazy(() => import('@/components/PdfToImages')),
  },
  {
    id: 'pdf-lock',
    category: 'PDF and documents',
    seoTitle: 'Password Protect a PDF with AES-256',
    description:
      'Add a password to a PDF and limit printing, copying or editing. The file is encrypted in your browser, not uploaded.',
    label: 'Lock PDF',
    icon: LockKeyhole,
    path: '/lock-pdf',
    component: lazy(() => import('@/components/PdfLock')),
  },
  {
    id: 'pdf-unlock',
    category: 'PDF and documents',
    seoTitle: 'Unlock PDF: Remove a Password You Know',
    description:
      'Remove the password and restrictions from a PDF you can open, and download an unlocked copy. Nothing is uploaded.',
    label: 'Unlock PDF',
    icon: LockOpen,
    path: '/unlock-pdf',
    component: lazy(() => import('@/components/PdfUnlock')),
  },
  {
    id: 'pdf-sign',
    category: 'PDF and documents',
    seoTitle: 'Sign PDF: Add Your Signature',
    description:
      'Draw, type or upload a signature and place it on any page of a PDF. Your document and signature stay in your browser.',
    label: 'Sign PDF',
    icon: PenLine,
    path: '/sign-pdf',
    component: lazy(() => import('@/components/PdfSign')),
  },
  {
    id: 'pdf-fill',
    category: 'PDF and documents',
    seoTitle: 'Fill In a PDF Form Online',
    description:
      'Fill the text boxes, checkboxes and lists of a PDF form with a live preview, then download it. Nothing is uploaded.',
    label: 'Fill PDF Form',
    icon: TextCursorInput,
    path: '/fill-pdf-form',
    component: lazy(() => import('@/components/PdfFillForm')),
  },
  {
    id: 'pdf-watermark',
    category: 'PDF and documents',
    seoTitle: 'Add a Watermark to a PDF',
    description:
      'Stamp text or a logo across PDF pages, with size, opacity, angle and tiling, and preview it before you download.',
    label: 'Watermark PDF',
    icon: Stamp,
    path: '/watermark-pdf',
    component: lazy(() => import('@/components/PdfWatermark')),
  },
  {
    id: 'pdf-page-numbers',
    category: 'PDF and documents',
    seoTitle: 'Add Page Numbers to a PDF',
    description:
      'Number the pages of a PDF at the top or bottom, with your choice of format and starting number, in your browser.',
    label: 'Page Numbers',
    icon: ListOrdered,
    path: '/add-page-numbers-to-pdf',
    component: lazy(() => import('@/components/PdfPageNumbers')),
  },
  {
    id: 'word-counter',
    category: 'Text',
    seoTitle: 'Word Counter: Count Words and Characters',
    description:
      'Count words, characters, sentences and paragraphs as you type, with reading and speaking time. Your text is not uploaded.',
    label: 'Word Counter',
    icon: WholeWord,
    path: '/word-counter',
    component: lazy(() => import('@/components/WordCounter')),
  },
  {
    id: 'image-resizer',
    category: 'Images',
    seoTitle: 'Image Resizer and Compressor, No Upload',
    description:
      'Resize and compress JPG, PNG and WebP images by pixels or percent, and compare file sizes. Your images are not uploaded.',
    label: 'Image Resizer',
    icon: Scaling,
    path: '/image-resizer-compressor',
    component: lazy(() => import('@/components/ImageResizer')),
  },
  {
    id: 'image-cropper',
    category: 'Images',
    seoTitle: 'Crop Image Online, No Upload',
    description:
      'Crop JPG, PNG and WebP images by dragging or typing exact pixels, with square, 16:9 and other shapes. No upload.',
    label: 'Image Cropper',
    icon: Crop,
    path: '/image-cropper',
    component: lazy(() => import('@/components/ImageCropper')),
  },
  {
    id: 'collage-maker',
    category: 'Images',
    seoTitle: 'Photo Collage Maker, No Upload',
    description:
      'Make a photo collage from up to 16 pictures, with grid layouts, spacing and background colour. No upload or watermark.',
    label: 'Collage Maker',
    icon: Grid2x2,
    path: '/collage-maker',
    component: lazy(() => import('@/components/CollageMaker')),
  },
  {
    id: 'meme-maker',
    category: 'Images',
    seoTitle: 'Free Meme Maker: Add Text to Photos, No Upload',
    description:
      'Add captions to your own photo, choose font, colour and size, drag and rotate the text, and download it. No watermark.',
    label: 'Meme Maker',
    icon: Laugh,
    path: '/meme-maker',
    component: lazy(() => import('@/components/MemeMaker')),
  },
  {
    id: 'heic-to-jpg',
    category: 'Images',
    seoTitle: 'HEIC to JPG Converter, No Upload',
    description:
      'Convert iPhone HEIC and HEIF photos to JPG or PNG, one or many at a time. Photos are converted in your browser.',
    label: 'HEIC to JPG',
    icon: Images,
    path: '/heic-to-jpg',
    component: lazy(() => import('@/components/HeicToJpg')),
  },
  {
    id: 'image-to-base64',
    category: 'Images',
    seoTitle: 'Image to Base64 Converter, Free and No Upload',
    description:
      'Convert a PNG, JPG, SVG or other image to a Base64 string, data URL, HTML img tag or CSS background. Nothing is uploaded.',
    label: 'Image to Base64',
    icon: FileCode2,
    path: '/image-to-base64',
    component: lazy(() => import('@/components/ImageToBase64')),
  },
  {
    id: 'base64-to-image',
    category: 'Images',
    seoTitle: 'Base64 to Image Converter, Free and No Upload',
    description:
      'Paste a Base64 string or data URL to preview the image, check its size and download it as a file. Nothing is uploaded.',
    label: 'Base64 to Image',
    icon: Image,
    path: '/base64-to-image',
    component: lazy(() => import('@/components/Base64ToImage')),
  },
]
