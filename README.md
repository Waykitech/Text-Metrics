# Text Metrics

A Dynamic Action plug-in for Oracle APEX 26.1 and later that shows a live counter below a Text Field or Textarea: characters, words, lines and UTF-8 bytes. With a maximum set, the character count turns into a warning near the limit and into an error when the limit is reached or exceeded.

```
Characters: 172 / 200   Words: 31   Lines: 3   Bytes: 181
```

## Requirements

- Oracle APEX **26.1 or later**.
- No database objects: the JavaScript and CSS ship inside the plug-in.

## Installation

1. In App Builder, go to **Import**.
2. Choose `dist/dynamic_action_plugin_text_metrics.sql`, set File Type to **Plug-in**, and click Next.
3. Pick the target application and click **Install**.

## Usage

1. Create a Dynamic Action with event **Page Load**.
2. Add the action **Text Metrics**.
3. Set **Affected Elements** to the items to measure.

The counter follows typing, pasting and values set with `apex.item().setValue()`.

## Attributes

| Attribute | Default | Description |
|---|---|---|
| Show Characters | Yes | Character count, shown as `count / maximum` when a maximum applies. |
| Show Words | Yes | Groups of characters separated by whitespace. |
| Show Lines | No | Number of lines. An empty value has 0 lines. |
| Show UTF-8 Bytes | No | Size in UTF-8 bytes, useful for `VARCHAR2` columns with BYTE length semantics. |
| Maximum Characters | 0 | Use 0 to take the item's own **Maximum Length**, if it has one. |
| Warning Threshold (%) | 80 | Percentage of the maximum at which the count turns into a warning. Use 0 to only highlight the maximum. |
| Enforce Maximum | No | Sets the browser `maxlength` so users can't type or paste beyond the maximum. When No, longer text is allowed and only highlighted. |

## Event

The custom event `text-metrics-status-change` fires on the item when the page loads and whenever the status changes. In a Dynamic Action on that event, `this.data` is:

```json
{ "status": "warning", "characters": 172, "words": 31, "lines": 3, "bytes": 181, "maxCharacters": 200 }
```

`status` is `none` (no maximum), `ok`, `warning`, `limit` or `over`. For example, use it to disable a button while the status is `over`.

## Translations

The labels can be translated with Text Messages in Shared Components (`%0` is the count, `%1` the maximum):

| Name | Default text |
|---|---|
| `TEXT_METRICS.CHARACTERS` | `Characters: %0` |
| `TEXT_METRICS.CHARACTERS_MAX` | `Characters: %0 / %1` |
| `TEXT_METRICS.WORDS` | `Words: %0` |
| `TEXT_METRICS.LINES` | `Lines: %0` |
| `TEXT_METRICS.BYTES` | `Bytes: %0` |

Set **Used in JavaScript** to On for each message.

## Notes

- This is user guidance only: always validate the length on the server as well.
- Characters are counted as Unicode code points, so an emoji counts as one. The browser's `maxlength` counts UTF-16 units, so with Enforce Maximum an emoji takes two places.
- Colors come from the Universal Theme palette, so they follow the theme style, including dark styles.

## Project structure

```
src/        APEXlang source: plugin.apx, custom-attributes.apx, static-files/
dist/       Plug-in export, ready to import
tests/      Unit tests for the counting rules
```

Run the tests with Node.js; no dependencies are needed:

```
node tests/measure.test.js
```

## Authors and support

Text Metrics is created and maintained by [Waykitech](https://github.com/Waykitech).
Report bugs and request features through [GitHub issues](https://github.com/Waykitech/Text-Metrics/issues).
For other questions, contact info@waykitech.com.

## License

[MIT](LICENSE). Copyright (c) 2026 Waykitech.

The JavaScript and CSS files begin with a one-line license banner (`/*! ... */`). Keep it when you copy or minify the files, as the MIT License requires the copyright notice to be preserved.
