/**
 * One question per tool for the home page, keyed by the tool's id. Every answer must match what
 * the tool really does, and should not repeat the tool page's own questions (toolContent.ts).
 */
export const toolQuestions: Record<string, { q: string; a: string }> = {
  'doc-converter': { q: 'How do I convert a PDF or Word file to plain text?', a: 'Choose the format you have and the one you want, add the file and press Convert. Only the text is carried over, not the layout.' },
  'pdf-merge': { q: 'How do I combine several PDF files into one?', a: 'Add the files to Merge PDF, put them in order with the arrows and press Merge.' },
  'pdf-split': { q: 'How do I take a few pages out of a PDF?', a: 'Open it in Split PDF, enter the page numbers, such as 1-3, 5, and download the result.' },
  'pdf-organize': { q: 'How do I rotate or delete pages in a PDF?', a: 'Organize PDF shows a preview of every page, with buttons to rotate, move or delete it.' },
  'images-to-pdf': { q: 'How do I turn photos into a PDF?', a: 'Add your images to Images to PDF, set their order, page size and margin, and press Create PDF.' },
  'pdf-to-images': { q: 'How do I save PDF pages as pictures?', a: 'PDF to Images turns the pages you choose into PNG or JPG files at 72, 150 or 300 DPI.' },
  'pdf-lock': { q: 'How do I put a password on a PDF?', a: 'Open the file in Lock PDF, type a password twice and download the encrypted copy.' },
  'pdf-unlock': { q: 'How do I remove a password from a PDF?', a: 'If you know the password, enter it in Unlock PDF and download an unlocked copy.' },
  'pdf-sign': { q: 'How do I sign a PDF without printing it?', a: 'In Sign PDF, draw, type or upload your signature, then click the page where it belongs.' },
  'pdf-fill': { q: 'How do I fill in a PDF form?', a: 'Fill PDF Form lists the fields of a fillable PDF. Complete them and download the filled copy.' },
  'pdf-watermark': { q: 'How do I stamp “Draft” or a logo on a PDF?', a: 'Watermark PDF places your text or image on the pages, with settings for size, opacity and angle.' },
  'pdf-page-numbers': { q: 'How do I add page numbers to a PDF?', a: 'In Page Numbers, pick the format, position and starting number, then download the file.' },

  parser: { q: 'How do I check whether my JSON is valid?', a: 'Paste it into JSON Parser. It reports the error, or shows the document formatted, minified or as a tree.' },
  diff: { q: 'How do I find the differences between two JSON files?', a: 'Put one on each side of JSON Comparator. Added, removed and changed values are counted and marked.' },
  'json-csv': { q: 'How do I open JSON data in a spreadsheet?', a: 'Convert it with CSV ↔ JSON and download the CSV file. It also converts CSV back to JSON.' },
  'yaml-json': { q: 'How do I convert a YAML file to JSON?', a: 'Paste or upload it in YAML ↔ JSON and press Convert. The same tool turns JSON into YAML.' },
  'json-ts': { q: 'How do I get TypeScript types from an API response?', a: 'Paste a sample response into JSON to TypeScript, name the top type and copy the result.' },
  sql: { q: 'How do I make a long SQL query readable?', a: 'SQL Formatter indents it for the dialect, keyword case and indent you choose. It does not run the query.' },
  'json-schema': { q: 'How do I validate JSON against a schema?', a: 'Paste the schema and the document into JSON Schema to see each problem listed.' },
  xml: { q: 'How do I format or minify XML?', a: 'XML Formatter indents or compacts the document and checks that it is well formed.' },

  base64: { q: 'How do I decode a Base64 string?', a: 'Choose Decode in the Base64 tool and paste the string. It handles both text and images.' },
  timestamp: { q: 'How do I read a Unix timestamp?', a: 'Enter it in Timestamp Converter to see it as ISO 8601, local time and other time zones.' },
  url: { q: 'How do I encode special characters for a URL?', a: 'URL Encode / Decode percent-encodes your text, decodes it again and lists query parameters.' },
  'html-entities': { q: 'How do I escape text for HTML?', a: 'HTML Entities encodes characters such as & and < so they show as text, and decodes them back.' },
  'number-base': { q: 'How do I convert between binary, decimal and hex?', a: 'Choose the base of your number in Number Base and type it. Bases from 2 to 36 are accepted.' },
  color: { q: 'How do I convert a HEX colour to RGB or HSL?', a: 'Type it into Color Converter, or use the picker, and copy the notation you need.' },

  keys: { q: 'How do I create an RSA key pair?', a: 'Choose RSA and a size in Key Generator, press Generate and save both keys before leaving the page.' },
  signature: { q: 'How do I sign a message or verify a signature?', a: 'Signature Tool signs with your private key or secret, and verifies with the public key or secret.' },
  jwt: { q: 'How do I see what is inside a JWT?', a: 'Paste the token into JWT Decoder to read its header, claims and expiry time.' },
  hash: { q: 'How do I check that a download is intact?', a: 'Choose the file in Hash Generator and compare the result with the hash the publisher gives.' },
  bcrypt: { q: 'How do I test a password against a bcrypt hash?', a: 'Choose Verify in Bcrypt Tool, then enter the password and the hash.' },
  password: { q: 'How do I generate a strong password?', a: 'Set the length and kinds of character in Password Generator, then copy one into your password manager.' },
  certificate: { q: 'How do I check when an SSL certificate expires?', a: 'Paste or upload the certificate in Certificate Decoder to see its dates and names.' },

  regex: { q: 'How do I test a regular expression?', a: 'Type the pattern in Regex Tester and paste some text. Matches and groups are shown as you go.' },
  'text-diff': { q: 'How do I compare two versions of a text?', a: 'Paste them side by side in Text Diff to see which lines and words changed.' },
  markdown: { q: 'How do I preview a README before publishing it?', a: 'Paste it into Markdown Preview to see how it looks, and copy or download the HTML.' },
  case: { q: 'How do I rename text to camelCase or snake_case?', a: 'Paste one name per line into Case Converter and copy the style you want.' },

  uuid: { q: 'How do I generate many UUIDs at once?', a: 'UUID Generator makes up to 100 at a time, in version 4 or version 7.' },
  cron: { q: 'How do I know when a cron job will run?', a: 'Type the expression into Cron Explainer to read it in plain words with the next run times.' },
  qr: { q: 'How do I make a QR code for a link?', a: 'Paste the link into QR Code Generator and download it as PNG or SVG.' },
  chmod: { q: 'How do I work out a Unix file permission number?', a: 'Tick the permissions in chmod Calculator and copy the command it shows.' },
  cidr: { q: 'How many hosts are in a subnet?', a: 'Enter the address and prefix, such as 10.0.0.5/22, in IP / CIDR to see the range and host count.' },
  curl: { q: 'How do I turn a cURL command into code?', a: 'Paste it into cURL Converter and choose JavaScript or Python.' },

  'word-counter': { q: 'How many words is my essay?', a: 'Paste it into Word Counter to see the words, characters, sentences and reading time.' },
  'image-resizer': { q: 'How do I make a photo’s file size smaller?', a: 'Add it to Image Resizer, lower the quality or the dimensions, press Process and download the result.' },
  'image-cropper': { q: 'How do I cut out part of a picture?', a: 'Open it in Image Cropper, drag the box over the part you want and press Download crop.' },
  'collage-maker': { q: 'How do I put several photos into one picture?', a: 'Add them to Collage Maker, pick a layout and press Download collage.' },
  'meme-maker': { q: 'How do I write text on a picture to make a meme?', a: 'Open the photo in Meme Maker, press Add text, drag the caption into place and press Download meme.' },
  'heic-to-jpg': { q: 'How do I open an iPhone photo that will not display?', a: 'If it is a .heic file, HEIC to JPG turns it into a JPG that ordinary programs can open.' },
  'image-to-base64': { q: 'How do I turn a picture into Base64?', a: 'Choose it in Image to Base64 and copy the data URL, HTML or CSS.' },
  'base64-to-image': { q: 'How do I view an image stored as Base64?', a: 'Paste the string into Base64 to Image to preview and download it.' },
}
