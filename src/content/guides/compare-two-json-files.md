When an API response, a config file or a test fixture changes, reading both versions side by side is slow and easy to get wrong. A structural comparison shows only what really changed.

## 1. Check that both files are valid

A comparison needs two valid documents. Paste each one into [JSON Parser](/json-parser), or upload the file, and fix any errors it reports. The usual causes are trailing commas, single quotes, unquoted keys and comments, none of which are allowed in JSON.

Integers larger than 9,007,199,254,740,991 lose precision in any JavaScript parser, as they do here. If your data has IDs that large, treat them as strings.

## 2. Compare them

Open [JSON Comparator](/json-compare). Paste the original on the left and the changed version on the right, or drop a file on each. It compares structure, so spacing and key order do not count as differences.

- The counts show how many values were **added**, **removed** and **changed**.
- Switch to **Tree** to see where they are. Green is added, red is removed and amber is changed.
- Press **Report** to download the differences as a JSON file, or copy the paths that changed.

## 3. Cut out the noise

Fields such as timestamps and generated IDs differ every time and bury the real changes. List their paths to leave them out, for example `items.*.id`. The **Aa** button ignores letter case in string values, though not in key names.

Arrays are compared by position. If the same items may come in a different order, turn on **Ignore order**. Equal items then match anywhere, and an edited item shows as one removed and one added.

## Is my data uploaded?

No. Both tools run in your browser, so your JSON stays on your device. The [privacy policy](/privacy-policy) says what is saved in your browser, including the text you type here.
