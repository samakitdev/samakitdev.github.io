/**
 * Text shown under each tool, keyed by the tool's id. Kept apart from tools.ts so that it is
 * loaded only when needed. Every statement must match what the tool really does.
 */
export interface ToolContent {
  about: string
  steps: string[]
  faqs: { q: string; a: string }[]
  /** Ids of related tools. Links must go both ways (tests/seo.test.ts checks this). */
  related: string[]
  /** True if the tool saves what you type in this browser. */
  savesInput?: boolean
  /** True to leave the "About" section off the page. */
  hideInfo?: boolean
}

export const toolContent: Record<string, ToolContent> = {
  parser: {
    about: 'Check that a JSON document is valid, then read it formatted, minified or as a collapsible tree.',
    steps: [
      'Paste JSON into the input box, or upload a .json file.',
      'Choose Pretty, Minify or Tree.',
      'To pull out one value, type a path such as users.0.name and press Query.',
    ],
    faqs: [
      { q: 'Why is my JSON invalid?', a: 'Common causes are trailing commas, single quotes, unquoted keys and comments. None of these are allowed in JSON.' },
      { q: 'Are very large numbers kept exactly?', a: 'No. Integers beyond 9,007,199,254,740,991 lose precision, as they do in any JavaScript parser. Send such IDs as strings.' },
    ],
    related: ['diff', 'yaml-json', 'json-csv', 'json-ts', 'json-schema', 'xml'],
    savesInput: true,
  },
  diff: {
    about: 'Compare two JSON documents by their structure, so formatting and key order do not count as differences. Ignore noisy paths, search keys and copy the paths that changed.',
    steps: [
      'Paste the original JSON on the left and the changed JSON on the right, or drop a file on each.',
      'Read the counts of added, removed and changed values, and switch to Tree to see them.',
      'Press Report to download the differences as a JSON file.',
    ],
    faqs: [
      { q: 'What do the colours mean?', a: 'Green is added, red is removed and amber is changed.' },
      { q: 'How are arrays compared?', a: 'By position, unless you turn on Ignore order. Then equal items match anywhere, and an edited item shows as removed and added.' },
      { q: 'Can I ignore some values or letter case?', a: 'Yes. List paths such as items.*.id to leave them out. The Aa button ignores case in string values, not in key names.' },
    ],
    related: ['parser', 'text-diff'],
    savesInput: true,
  },
  base64: {
    about: 'Turn text or images into Base64 and back again. Text is treated as UTF-8, so any language and emoji work.',
    steps: [
      'Choose Text or Image, then Encode or Decode.',
      'Type or paste your input, or choose an image file.',
      'Copy or download the result.',
    ],
    faqs: [
      { q: 'Is Base64 a form of encryption?', a: 'No. Anyone can decode it. Do not use it to protect secrets.' },
      { q: 'Does it accept URL-safe Base64?', a: 'Yes, when decoding text, with or without padding. Encoding produces standard Base64.' },
    ],
    related: ['url', 'hash', 'jwt', 'html-entities', 'image-to-base64', 'base64-to-image'],
    savesInput: true,
  },
  'doc-converter': {
    about: 'Take the text out of a PDF, DOCX, TXT or HTML file and save it in another of these formats.',
    steps: [
      'Pick the format you have and the format you want.',
      'Choose the file and press Convert.',
      'Check the preview, then download the result.',
    ],
    faqs: [
      { q: 'Is the original layout kept?', a: 'No. Only the text is carried over; images, fonts and tables are not. HTML to HTML keeps the file as it is.' },
      { q: 'Can it read scanned PDFs?', a: 'No. There is no text recognition, so a scanned page produces no text.' },
      { q: 'Why are some characters wrong in the PDF output?', a: 'The built-in PDF font covers mainly Latin characters.' },
    ],
    related: ['json-csv', 'markdown', 'pdf-merge'],
  },
  uuid: {
    about: 'Create up to 100 UUIDs at once: random version 4, time-ordered version 7, or the nil UUID.',
    steps: ['Choose a version and how many you need.', 'Press Regenerate for a new set.', 'Copy one UUID or all of them.'],
    faqs: [
      { q: 'What is the difference between v4 and v7?', a: 'A v4 UUID is random. A v7 UUID starts with the time it was made, so values sort by creation time, which suits database keys.' },
      { q: 'Does a v7 UUID reveal anything?', a: 'Yes, its creation time. Use v4 if that should stay private.' },
    ],
    related: ['timestamp'],
  },
  keys: {
    about: "Generate RSA and ECDSA key pairs or HMAC secrets with your browser's built-in cryptography.",
    steps: ['Choose RSA, ECDSA or HMAC, and a size or curve.', 'Press Generate.', 'Copy or download the keys.'],
    faqs: [
      { q: 'What format are the keys?', a: 'PEM: PKCS#8 for private keys and SPKI for public keys. HMAC secrets are 256 bits, shown in Base64 and hex.' },
      { q: 'Are the keys stored anywhere?', a: 'No. They disappear when you leave the page, so save them first.' },
    ],
    related: ['signature', 'password', 'certificate'],
  },
  signature: {
    about: 'Sign a message and check signatures with RSA (SHA-256), ECDSA (P-256, P-384, P-521) or HMAC-SHA256.',
    steps: [
      'Choose an algorithm.',
      'Paste the private key or secret and your message, then press Sign.',
      'To check a signature, paste the public key or secret and the signature, then press Verify.',
    ],
    faqs: [
      { q: 'Why does OpenSSL reject my ECDSA signature?', a: 'This tool uses the raw r and s format of Web Crypto. OpenSSL expects DER.' },
      { q: 'How is an HMAC secret read?', a: 'As text by default. Switch to Base64 or Hex if your secret is encoded.' },
    ],
    related: ['keys', 'hash', 'jwt'],
  },
  jwt: {
    about: 'Read the header and claims of a JSON Web Token, see when it expires and check its signature.',
    steps: [
      'Paste the token. A leading "Bearer " is ignored.',
      'Read the header, payload and times.',
      'To check the signature, paste the secret or public key and press Verify.',
    ],
    faqs: [
      { q: 'Does decoding prove a token is genuine?', a: 'No. Anyone can write a token that decodes. Only a valid signature, checked with the right key, shows who issued it and that it was not changed.' },
      { q: 'Which algorithms can be verified?', a: 'HS, RS, PS and ES, each with SHA-256, 384 or 512. EdDSA and encrypted tokens (JWE) are not supported.' },
      { q: 'Is my token saved?', a: 'No. The token and key are gone when you leave the page.' },
    ],
    related: ['signature', 'base64', 'certificate'],
  },
  hash: {
    about: 'Compute SHA-1, SHA-256, SHA-384 or SHA-512 digests of text or a file, for example to check a download.',
    steps: ['Choose an algorithm and hex or Base64 output.', 'Type your text or choose a file up to 500 MB.', 'Copy the hash, or paste an expected one to compare.'],
    faqs: [
      { q: 'Can a hash be reversed?', a: 'No. You can only hash a guess and compare the two results.' },
      { q: 'Should I hash passwords with SHA?', a: 'No. SHA is too fast for that; use a password hash such as bcrypt. Avoid SHA-1 for anything security related.' },
    ],
    related: ['base64', 'signature', 'bcrypt'],
  },
  'json-csv': {
    about: 'Convert JSON to CSV for spreadsheets, or CSV back to JSON.',
    steps: ['Choose the direction.', 'Paste your data or upload a file.', 'Press Convert, then copy or download.'],
    faqs: [
      { q: 'What happens to nested JSON?', a: 'It is flattened into columns such as address.city or items[0].name.' },
      { q: 'Will leading zeros survive?', a: 'Yes. CSV values stay as text unless you tick the box to detect numbers, booleans and null.' },
      { q: 'Can I use semicolons or tabs?', a: 'No. Only comma-separated files are read.' },
    ],
    related: ['parser', 'yaml-json', 'doc-converter'],
  },
  timestamp: {
    about: 'Turn a Unix timestamp or date string into readable times in several time zones.',
    steps: ['Enter a timestamp or date, or press Now.', 'Read the Unix, ISO 8601 and local forms.', 'Copy the one you need.'],
    faqs: [
      { q: 'Seconds or milliseconds?', a: 'Numbers below 100,000,000,000 are read as seconds, larger ones as milliseconds.' },
      { q: 'How is a four-digit number read?', a: 'As a year, so 2026 means 1 January 2026 UTC.' },
    ],
    related: ['uuid', 'cron'],
  },
  bcrypt: {
    about: 'Create a bcrypt hash of a password, or check whether a password matches an existing hash.',
    steps: ['Choose Hash or Verify.', 'Enter the password, and the hash if you are verifying.', 'Press the button and read the result.'],
    faqs: [
      { q: 'What do the rounds mean?', a: 'The cost factor. Each step up doubles the work, for you and for an attacker.' },
      { q: 'Is there a length limit?', a: 'Yes. bcrypt uses only the first 72 bytes of a password.' },
      { q: 'Can I decrypt a bcrypt hash?', a: 'No. Hashing is one-way; you can only test a password against it.' },
    ],
    related: ['hash', 'password'],
  },
  url: {
    about: 'Percent-encode text for use in a URL, decode it again, and list the parameters of a query string.',
    steps: ['Choose Encode or Decode.', 'Paste your text or URL.', 'Copy the result, or read the parsed parameters.'],
    faqs: [
      { q: 'Should I encode a whole URL?', a: 'Only if it is going inside another URL. Encoding treats : / ? and & as ordinary characters.' },
      { q: 'What happens to a + sign?', a: 'In the parameter list it means a space. The decoded text keeps it as +.' },
    ],
    related: ['base64', 'regex', 'qr', 'html-entities', 'curl'],
  },
  'yaml-json': {
    about: 'Convert YAML configuration to JSON, or JSON to YAML.',
    steps: ['Choose the direction.', 'Paste your data or upload a file.', 'Press Convert, then copy or download.'],
    faqs: [
      { q: 'Are anchors and merge keys supported?', a: 'Yes. Aliases and << merge keys are expanded in the JSON.' },
      { q: 'Are comments kept?', a: 'No. JSON has no comments.' },
      { q: 'Can one file hold several documents?', a: 'No. Convert one YAML document at a time.' },
    ],
    related: ['parser', 'json-csv'],
  },
  regex: {
    about: 'Try a regular expression against sample text and see every match, its position and its capture groups.',
    steps: [
      'Type a pattern, without the surrounding slashes, and tick the flags you need.',
      'Paste your test text and read the highlighted matches.',
      'Tick Replace to preview a substitution such as $1.',
    ],
    faqs: [
      { q: 'Which regex flavour is this?', a: "JavaScript, as run by your browser. Some syntax from PCRE, Python or Go behaves differently or is not supported." },
      { q: 'What happens with a very slow pattern?', a: 'It is stopped after two seconds, so the page does not freeze.' },
      { q: 'Why is only one match shown?', a: 'The g flag is off. Turn it on to find every match.' },
    ],
    related: ['text-diff', 'url'],
  },
  'text-diff': {
    about: 'Compare two pieces of text, such as logs, configuration files or drafts, and see which lines differ, side by side.',
    steps: [
      'Paste the original text on the left and the changed text on the right.',
      'Tick Ignore spacing or Ignore case if those changes do not matter.',
      'Copy or download the differences.',
    ],
    faqs: [
      { q: 'Are changes inside a line highlighted?', a: 'Yes. Changed words and symbols are marked, unless the two lines have no words in common or are very long.' },
      { q: 'Is there a size limit?', a: 'Large texts that share little cannot be compared. Texts with small differences can be much longer.' },
    ],
    related: ['diff', 'regex', 'markdown', 'case', 'word-counter'],
  },
  password: {
    about: "Create random passwords using your browser's cryptographic random number generator.",
    steps: ['Set the length.', 'Choose which kinds of character to use.', 'Copy one password or all of them.'],
    faqs: [
      { q: 'Are the passwords saved?', a: 'No. They disappear when you leave the page, so store them in a password manager.' },
      { q: 'What do the bits mean?', a: 'An estimate of how hard the password is to guess. Each extra bit doubles the work.' },
    ],
    related: ['bcrypt', 'keys', 'pdf-lock'],
  },
  cron: {
    about: 'Check what a cron schedule means before you deploy it.',
    steps: [
      'Type a five-field expression or pick an example.',
      'Read the description.',
      'Check the next run times in local time or UTC.',
    ],
    faqs: [
      { q: 'Are seconds or years supported?', a: 'No. Only the five standard fields and shortcuts such as @daily. Quartz symbols such as L, W and # are not supported.' },
      { q: 'What if both day fields are set?', a: 'The job runs when either one matches, as in standard cron. If one of them starts with *, both must match.' },
      { q: 'Which time zone does my server use?', a: 'Often UTC, but check its settings. This page cannot know them.' },
    ],
    related: ['timestamp'],
  },
  markdown: {
    about: 'Draft a README, comment or note in Markdown, check how it looks, and take the HTML with you.',
    steps: [
      'Type or paste Markdown, or upload a .md file.',
      'Read the preview beside it.',
      'Press Copy HTML, or Download to save an HTML file.',
    ],
    faqs: [
      { q: 'Which Markdown is supported?', a: 'CommonMark, plus tables, strikethrough and automatic links. Task lists and footnotes are not supported.' },
      { q: 'Why is my image not shown?', a: 'The preview does not fetch images from other sites. Images embedded as data are shown, and a downloaded file keeps your image addresses.' },
      { q: 'Can I use HTML inside the Markdown?', a: 'No. HTML tags are shown as text, so pasted content cannot run anything.' },
    ],
    related: ['doc-converter', 'text-diff', 'word-counter'],
    savesInput: true,
  },
  qr: {
    about: 'Create a QR code that holds your link or text directly, with no redirect service in between.',
    steps: [
      'Type or paste a link or text.',
      'Choose an error correction level if the default does not suit.',
      'Download the code as PNG or SVG, and scan it once to check it.',
    ],
    faqs: [
      { q: 'Does the QR code expire?', a: 'No. The text is stored in the pattern itself. A link stops working only if the page it points to goes away.' },
      { q: 'Which error correction level should I use?', a: 'Medium suits most uses. A higher level survives more damage but makes a denser code that holds less text.' },
      { q: 'Can I make a Wi-Fi code?', a: 'Yes. Enter WIFI:T:WPA;S:network-name;P:password;; with your own details.' },
    ],
    related: ['url'],
  },
  'html-entities': {
    about: 'Make text safe to place in HTML, or turn entities such as &amp; back into readable characters.',
    steps: ['Choose Encode or Decode.', 'Paste your text.', 'Copy the result.'],
    faqs: [
      { q: 'Which characters must be encoded?', a: 'Usually & < > and quotes. Accents and emoji can stay as they are in a UTF-8 page.' },
      { q: 'Does encoding make user input safe everywhere?', a: 'No. It covers HTML text and quoted attributes, not scripts, styles or URLs.' },
    ],
    related: ['url', 'base64'],
  },
  'number-base': {
    about: 'Convert a whole number from any base between 2 and 36 and read it in the common ones at once.',
    steps: ['Choose the base your number is written in.', 'Type the number.', 'Copy the form you need.'],
    faqs: [
      { q: 'Are large numbers exact?', a: 'Yes. Whole numbers of any size are converted without rounding.' },
      { q: 'Can I convert fractions or negative bytes?', a: 'Fractions are not supported. A negative number keeps its minus sign; it is not shown as two’s complement.' },
    ],
    related: ['color', 'chmod', 'cidr'],
  },
  color: {
    about: 'Paste a colour in one notation and get it in the others, with a preview.',
    steps: ['Type a HEX, RGB or HSL colour, or use the picker.', 'Check the swatch.', 'Copy the notation you need.'],
    faqs: [
      { q: 'Is transparency supported?', a: 'Yes. Use eight-digit HEX, rgba() or hsla().' },
      { q: 'Why did my HSL value change slightly?', a: 'Results are rounded to whole numbers, so converting back and forth can move by a step.' },
    ],
    related: ['number-base'],
  },
  case: {
    about: 'Turn a phrase or an existing identifier into the naming style your code needs.',
    steps: ['Type or paste text, one name per line.', 'Find the style you want.', 'Press Copy.'],
    faqs: [
      { q: 'How are words found?', a: 'By spaces, punctuation and changes from lower to upper case, so parseHTTPResponse is three words.' },
      { q: 'Are many lines handled?', a: 'Yes. Each line is converted on its own.' },
    ],
    related: ['json-ts', 'text-diff', 'word-counter'],
  },
  chmod: {
    about: 'See what a permission number means, or build one from checkboxes.',
    steps: ['Tick the permissions, or type the octal or symbolic form.', 'Read the other forms.', 'Copy the chmod command.'],
    faqs: [
      { q: 'What does 755 mean?', a: 'The owner can read, write and execute; the group and others can read and execute.' },
      { q: 'What are the special bits?', a: 'Set user ID and set group ID run a program as its owner or group. The sticky bit on a folder stops people deleting each other’s files.' },
    ],
    related: ['number-base'],
  },
  cidr: {
    about: 'Work out what a CIDR block covers before you put it in a firewall rule or network plan.',
    steps: ['Type an address with a prefix, such as 10.0.0.5/22.', 'Read the network and host range.', 'Copy any value.'],
    faqs: [
      { q: 'Why are there two fewer hosts than addresses?', a: 'In IPv4 the first address names the network and the last is for broadcast. /31 and /32 are exceptions.' },
      { q: 'Can I use a subnet mask?', a: 'Yes, for IPv4: 10.0.0.5 255.255.252.0.' },
      { q: 'Does it look anything up?', a: 'No. It only calculates; no address is contacted.' },
    ],
    related: ['number-base'],
  },
  'json-ts': {
    about: 'Turn a sample API response into TypeScript types you can paste into your code.',
    steps: ['Paste JSON or upload a .json file.', 'Set the name of the top type.', 'Copy or download the types.'],
    faqs: [
      { q: 'How are optional properties found?', a: 'A property missing from some items of an array is marked optional.' },
      { q: 'Are the types guaranteed to be right?', a: 'No. They describe only your sample, so check values that were null or arrays that were empty.' },
    ],
    related: ['parser', 'case', 'json-schema', 'curl'],
  },
  certificate: {
    about: 'Read what is inside an SSL or TLS certificate without sending it anywhere.',
    steps: ['Paste a PEM certificate or chain, or upload a .pem, .crt or .der file.', 'Check the expiry badge and names.', 'Copy any value.'],
    faqs: [
      { q: 'Is the certificate verified or trusted?', a: 'No. This only reads it. The signature, trust chain and revocation are not checked.' },
      { q: 'Can it fetch the certificate of a website?', a: 'No. The page makes no network requests, so supply the certificate yourself.' },
      { q: 'Should I paste my private key?', a: 'No. Only certificates are needed, and a key is rejected.' },
    ],
    related: ['keys', 'jwt'],
  },
  curl: {
    about: 'Turn a command copied from documentation or your browser’s network tab into code.',
    steps: ['Paste a command that starts with curl.', 'Choose JavaScript or Python.', 'Copy the code and read any warnings.'],
    faqs: [
      { q: 'Are all cURL options supported?', a: 'No. The common ones for method, headers, body, forms, authentication and cookies are. Others are listed as left out.' },
      { q: 'Is the request sent?', a: 'No. The command is only read.' },
      { q: 'Does Windows cmd syntax work?', a: 'No. Use the bash form of the command.' },
    ],
    related: ['url', 'json-ts'],
  },
  sql: {
    about: 'Indent a long query so that its clauses and joins are easy to read.',
    steps: ['Paste a query.', 'Choose the dialect, keyword case and indent.', 'Copy or download the result.'],
    faqs: [
      { q: 'Does it check that the query is correct?', a: 'No. It lays out the text and does not know your tables.' },
      { q: 'Is my query run?', a: 'No. Nothing connects to a database.' },
    ],
    related: ['xml'],
  },
  'json-schema': {
    about: 'Check that a document has the shape a JSON Schema requires.',
    steps: ['Paste the schema on the left.', 'Paste the document on the right.', 'Read the problems listed below.'],
    faqs: [
      { q: 'Which drafts are supported?', a: '4, 7, 2019-09 and 2020-12, chosen by $schema. Draft 6 is treated as 7, and 2020-12 is the default.' },
      { q: 'Are links to other schemas followed?', a: 'No. References must point inside the schema you paste.' },
    ],
    related: ['parser', 'json-ts'],
  },
  xml: {
    about: 'Indent or compact an XML document and check that it is well formed.',
    steps: ['Paste XML or upload a file.', 'Choose Format or Minify.', 'Copy or download the result.'],
    faqs: [
      { q: 'Is the XML checked against a schema?', a: 'No. Only that it is well formed. XSD and DTD rules are not checked.' },
      { q: 'Will whitespace in my text change?', a: 'No. Elements containing text are left exactly as written.' },
    ],
    related: ['parser', 'sql'],
  },
  'pdf-merge': {
    about: 'Join several PDF files into a single document without sending them anywhere.',
    steps: ['Add two or more PDF files, or drop them on the box.', 'Put them in order with the arrows.', 'Press Merge and download.'],
    faqs: [
      { q: 'Is there a limit on files or pages?', a: 'There is no set limit. Very large files depend on your device’s memory.' },
      { q: 'Are bookmarks and form fields kept?', a: 'Not reliably. The pages are copied, but bookmarks are dropped and fillable forms may stop working.' },
      { q: 'Can I merge a password-protected PDF?', a: 'Not directly. Make an unlocked copy with Unlock PDF first.' },
    ],
    related: ['pdf-split', 'pdf-organize', 'images-to-pdf', 'doc-converter', 'pdf-unlock', 'pdf-lock', 'pdf-page-numbers'],
  },
  'pdf-split': {
    about: 'Take the pages you need out of a PDF, or break a long file into smaller ones.',
    steps: ['Choose a PDF.', 'Pick how to split it and enter page numbers such as 1-3, 5.', 'Press Split and download.'],
    faqs: [
      { q: 'How do I write page ranges?', a: 'Separate parts with commas. 1-3 is pages one to three, 8- runs to the end and -4 starts at the beginning.' },
      { q: 'Why do I get a ZIP file?', a: 'When the result is more than one PDF, they are packed into one download.' },
    ],
    related: ['pdf-merge', 'pdf-organize', 'pdf-to-images', 'pdf-unlock'],
  },
  'pdf-organize': {
    about: 'Fix a scan that is sideways or out of order, and drop the pages you do not want.',
    steps: ['Choose a PDF and wait for the previews.', 'Rotate, move or delete pages with the buttons under each one.', 'Press Download PDF.'],
    faqs: [
      { q: 'Is my original file changed?', a: 'No. You download a new copy.' },
      { q: 'Does rotating lower the quality?', a: 'No. The pages are not redrawn; only their order and rotation change.' },
    ],
    related: ['pdf-merge', 'pdf-split'],
  },
  'images-to-pdf': {
    about: 'Collect photos, screenshots or scanned pages into one PDF.',
    steps: ['Add images, or drop them on the box.', 'Put them in order and choose a page size and margin.', 'Press Create PDF.'],
    faqs: [
      { q: 'Which formats can I use?', a: 'Any your browser can display, such as JPG, PNG, WebP and GIF. Only the first frame of an animation is used.' },
      { q: 'Is the quality changed?', a: 'Images keep their pixel size. JPG photos are saved again at high quality, and photo details such as location are not copied.' },
    ],
    related: ['pdf-merge', 'pdf-to-images', 'image-resizer', 'heic-to-jpg'],
  },
  'pdf-to-images': {
    about: 'Turn pages of a PDF into pictures for slides, documents or sharing.',
    steps: ['Choose a PDF.', 'Pick the format, resolution and, if you like, which pages.', 'Press Convert, then download one image or all of them.'],
    faqs: [
      { q: 'PNG or JPG?', a: 'PNG keeps text sharp. JPG usually makes smaller files for photos and scans.' },
      { q: 'Why do some characters look different or go missing?', a: 'Fonts that are not stored inside the PDF are replaced with ones on your device, and some such documents, often in Asian languages, show gaps.' },
    ],
    related: ['pdf-split', 'images-to-pdf'],
  },
  'pdf-unlock': {
    about: 'Stop typing the password every time: save a copy of your PDF that opens, prints and copies freely.',
    steps: [
      'Choose the protected PDF.',
      'Enter its password. Leave it empty if the file opens without one but blocks printing or copying.',
      'Press Unlock and download.',
    ],
    faqs: [
      { q: 'Can it recover a forgotten password?', a: 'No. It does not guess or crack passwords. You need the password to open the file.' },
      { q: 'Is my password or file sent anywhere?', a: 'No. Decryption happens in your browser, and the password is not saved.' },
      { q: 'Which files should I unlock?', a: 'Only ones you have the right to change, such as your own statements or documents.' },
    ],
    related: ['pdf-merge', 'pdf-split', 'pdf-lock'],
  },
  'pdf-lock': {
    about: 'Require a password to open a PDF before you email or share it.',
    steps: [
      'Choose a PDF.',
      'Type a password twice, and untick anything readers should not do.',
      'Press Lock and download.',
    ],
    faqs: [
      { q: 'How strong is the protection?', a: 'The file is encrypted with AES-256, so its strength depends on your password. Use a long one that is hard to guess.' },
      { q: 'Can I get the password back if I forget it?', a: 'No. Keep the original file or store the password in a password manager.' },
      { q: 'Do the printing and copying limits really stop people?', a: 'Not reliably. Anyone with the password can remove them, and some programs ignore them.' },
    ],
    related: ['pdf-unlock', 'pdf-merge', 'password', 'pdf-sign', 'pdf-fill', 'pdf-watermark'],
  },
  'pdf-sign': {
    about: 'Put your signature on a form or letter without printing and scanning it.',
    steps: ['Choose a PDF.', 'Draw, type or upload your signature.', 'Click the page to place it, drag or resize it, and download.'],
    faqs: [
      { q: 'Is this a legal digital signature?', a: 'It adds a picture of your signature. It is not a certificate-based digital signature, so check whether the recipient accepts that.' },
      { q: 'Is my signature saved?', a: 'No. It is gone when you leave the page.' },
      { q: 'What if the PDF already has a digital signature?', a: 'Saving changes will break the existing one. Ask the sender before adding to it.' },
    ],
    related: ['pdf-fill', 'pdf-lock'],
  },
  'pdf-fill': {
    about: 'Complete an application or tax form on your computer and save the filled copy.',
    steps: ['Choose a PDF that has form fields.', 'Fill the fields listed; the one you are in is outlined on the page.', 'Tick Flatten to stop further editing, then download.'],
    faqs: [
      { q: 'Why are no fields found?', a: 'The PDF may be a plain or scanned page without real form fields. Sign PDF can still place a signature on it.' },
      { q: 'Can I type in Hindi, Chinese or Arabic?', a: 'No. Form fields here support Latin letters, digits and common symbols only.' },
      { q: 'What does flatten do?', a: 'It turns the fields into ordinary page content, so the values cannot easily be changed.' },
    ],
    related: ['pdf-sign', 'pdf-lock'],
  },
  'pdf-watermark': {
    about: 'Mark a document as draft or confidential, or brand it with your logo.',
    steps: ['Choose a PDF.', 'Type the text or upload an image, and adjust size, opacity and angle.', 'Check the preview and download.'],
    faqs: [
      { q: 'Can someone remove the watermark?', a: 'Yes, with a PDF editor. It discourages reuse but does not prevent it.' },
      { q: 'Can I mark only some pages?', a: 'Yes. Enter page numbers such as 1-3, 5.' },
    ],
    related: ['pdf-page-numbers', 'pdf-lock'],
  },
  'pdf-page-numbers': {
    about: 'Number a merged or scanned document so people can refer to its pages.',
    steps: ['Choose a PDF.', 'Pick the format, position and starting number.', 'Check the preview and download.'],
    faqs: [
      { q: 'Can I leave the cover page unnumbered?', a: 'Yes. Set Skip first to the number of pages to leave out.' },
      { q: 'Are existing page numbers replaced?', a: 'No. New numbers are added on top of the page, so choose a free corner.' },
    ],
    related: ['pdf-watermark', 'pdf-merge'],
  },
  'word-counter': {
    about: 'See how long a text is while you write it: words, characters with and without spaces, sentences, paragraphs, and the time it takes to read or say it.',
    steps: [
      'Type or paste your text, or upload a plain text file.',
      'Read the counts, which change as you type.',
    ],
    faqs: [
      { q: 'What counts as a word?', a: 'Letters or numbers between spaces or dashes, so “well-known” is one word and a lone symbol is none. Chinese, Japanese and Thai text is split by your browser’s dictionary, so totals can differ between apps.' },
      { q: 'How are reading and speaking time worked out?', a: 'At 238 words a minute for silent reading and 130 for speaking. Your own pace may differ.' },
      { q: 'Why is the sentence count not exact?', a: 'Sentences are found from punctuation and line breaks, so an abbreviation such as “Dr. Lee” can count as an extra one.' },
    ],
    related: ['case', 'text-diff', 'markdown'],
    savesInput: true,
  },
  'image-resizer': {
    about: 'Change the width and height of images, shrink their file size, or both at once. Each result shows its new dimensions and how much smaller it is.',
    steps: [
      'Choose one or more images.',
      'Keep the size, or enter pixels or a percentage. Then choose the format and quality.',
      'Press Process, and download the images one by one or as a ZIP file.',
    ],
    faqs: [
      { q: 'Why does my PNG barely get smaller?', a: 'PNG keeps every pixel exactly, so the quality setting does not apply to it. Save as WebP or JPG, or reduce the dimensions. JPG has no transparency: clear areas turn white.' },
      { q: 'Is photo information such as location kept?', a: 'A newly saved image has none. If saving again would make a file larger and nothing else changed, the original is returned as it was, with its information.' },
      { q: 'What happens to an animated GIF?', a: 'Only its first frame is saved. Formats other than JPG, PNG and WebP are saved as PNG unless you choose otherwise.' },
    ],
    related: ['heic-to-jpg', 'images-to-pdf', 'image-cropper', 'collage-maker', 'meme-maker'],
  },
  'image-cropper': {
    about: 'Cut away the edges of a picture and keep the part you want, at any shape or a fixed one such as square or 16:9.',
    steps: [
      'Choose or drop an image.',
      'Drag the box and its handles, pick a shape, or type the position and size in pixels.',
      'Choose the format, then press Download crop.',
    ],
    faqs: [
      { q: 'Does cropping lower the quality?', a: 'The part you keep is not scaled. Saving as PNG keeps its pixels as the browser read them; JPG and WebP compress it again, at the quality you set.' },
      { q: 'Is photo information such as location kept?', a: 'No. The cropped file is newly saved and does not carry the original’s date, location or camera details.' },
    ],
    related: ['image-resizer', 'heic-to-jpg', 'collage-maker', 'meme-maker'],
  },
  'collage-maker': {
    about: 'Arrange several photos into one picture, as a grid, 2 × 1, 2 × 2, a row, a column or with one large photo, and save it without a watermark.',
    steps: [
      'Add up to 16 photos.',
      'Pick the layout, shape, spacing and background colour. Drag the thumbnails to reorder. Click a photo to zoom it, and drag it to choose which part shows.',
      'Choose the size and format, then press Download collage.',
    ],
    faqs: [
      { q: 'Why are the edges of my photos cut off?', a: 'Each photo fills its place without stretching, so what does not fit is trimmed. Drag it to move the part that shows, or try another layout or shape. Zooming in enlarges it, so a small photo can look soft.' },
      { q: 'How large can the collage be?', a: 'Up to 4096 pixels on its longer side. Photos larger than 2560 pixels are scaled down to that when added, which saves memory.' },
    ],
    related: ['image-cropper', 'image-resizer', 'meme-maker'],
    hideInfo: true,
  },
  'meme-maker': {
    about: 'Write captions on your own photo, style and turn each one, and save the picture without a watermark.',
    steps: [
      'Add or drop a photo.',
      'Press Add text and type your caption. Choose its font, size, colour and outline.',
      'Drag a text to move it, drag the handle at its corner to resize it, drag the round arrow above it to rotate it, or press the cross to remove it. Then press Download meme.',
    ],
    faqs: [
      { q: 'Which font gives the classic meme look?', a: 'Anton, a tall bold font that comes with the app, in white with a black outline. Arial, Comic Sans, Georgia and Courier depend on your device, which may show a similar font instead.' },
      { q: 'Is my work saved if I leave the page?', a: 'No. The photo and captions are held only while the page is open, so download your meme first.' },
      { q: 'What size is the finished picture?', a: 'The size of your photo. Photos longer than 4096 pixels on a side are scaled down to that.' },
    ],
    related: ['image-cropper', 'image-resizer', 'collage-maker'],
  },
  'heic-to-jpg': {
    about: 'HEIC is the format iPhones use for photos, and many programs and websites cannot open it. Turn these photos into ordinary JPG or PNG files.',
    steps: [
      'Choose or drop your .heic or .heif files.',
      'Pick JPG or PNG, and the JPG quality.',
      'Press Convert, then download the photos one by one or as a ZIP file.',
    ],
    faqs: [
      { q: 'Is anything lost in the conversion?', a: 'Date, location and camera details are not copied, and the colour profile is dropped, so colours can look slightly different.' },
      { q: 'What about Live Photos or bursts?', a: 'Only the main still picture of each file is converted.' },
      { q: 'Why does converting take a few seconds?', a: 'The decoder is downloaded the first time you convert, and a large photo takes time to decode on your device.' },
    ],
    related: ['image-resizer', 'images-to-pdf', 'image-cropper'],
  },
  'image-to-base64': {
    about: 'Embed a small picture directly in HTML, CSS, JSON or a test fixture instead of linking to a file.',
    steps: ['Choose or drop an image.', 'Pick Data URL, Base64 only, HTML or CSS.', 'Copy or download the result.'],
    faqs: [
      { q: 'What is the difference between a data URL and Base64 only?', a: 'A data URL starts with the image type, such as data:image/png;base64, so a browser can show it. Base64 only is the part after that.' },
      { q: 'Why is the result bigger than the file?', a: 'Base64 uses four characters for every three bytes, so it is about a third larger.' },
    ],
    related: ['base64-to-image', 'base64'],
  },
  'base64-to-image': {
    about: 'See what is inside a Base64 string from an API response, a database or a stylesheet, and save it as a file.',
    steps: ['Paste the string, or upload a text file holding it.', 'Check the preview, type and size.', 'Press Download.'],
    faqs: [
      { q: 'Which inputs work?', a: 'Bare Base64, a data URL, a quoted string, a CSS url(...) value or an img tag.' },
      { q: 'Which image types are recognised?', a: 'PNG, JPG, GIF, WebP, BMP and SVG. A data URL with another image type works if your browser can show it.' },
    ],
    related: ['image-to-base64', 'base64'],
  },
}
