---
sidebar_position: 5
---

# Edit Content

The **Edit Content** tab lets you find and replace text across note bodies in bulk. Replacements are applied only to the note body — the YAML frontmatter block is never modified.

## Content Replacements

Each replacement pair consists of:

- **Find**: The text or regex pattern to search for.
- **Replace with**: The replacement text.
- **Regex**: Toggle to treat the find pattern as a regular expression.

Click **+ Add replacement** to add more pairs. Replacements are applied in order — each pair runs on the result of the previous one.

### Plain text replacement

With Regex unchecked, the find string is matched literally. All occurrences in the note body are replaced.

**Example:** Replace `TODO` with `DONE` across all matched notes.

### Regex replacement

With Regex checked, the find string is interpreted as a JavaScript regular expression with the global flag. Capture groups (`$1`, `$2`, etc.) are available in the replacement text.

**Example:** Convert dates from `MM/DD/YYYY` to `YYYY-MM-DD`:

- Find: `(\d{2})/(\d{2})/(\d{4})`
- Replace: `$3-$1-$2`
- Regex: on

## Workflow

1. Switch to the **Edit Content** tab.
2. Set the scope and filters to select which notes to target.
3. Click **Analyze** to see how many files match.
4. Add one or more find/replace pairs in the **Content Replacements** section.
5. Click **Preview** to see how many files would be modified and how many replacements would occur.
6. Click **Apply** to execute the replacements.

All content replacements are fully undoable via the **Undo** command or the [History modal](./history).

## AI Assistant

The AI can fill the content replacement form automatically. In the AI section, describe the replacements you want in plain English.

**Examples:**

- "Replace all TODO markers with DONE in my project notes"
- "Convert all dates from MM/DD/YYYY to YYYY-MM-DD"
- "Remove all HTML tags from notes in the Archive folder"

The AI produces both the scope/filters and the replacement pairs.

## JSON Fill

Click the **JSON** button in the modal header to fill the form from a JSON object. The template includes a `contentReplacements` array:

```json
{
  "filenameFilter": "",
  "frontmatterFilter": "",
  "contentFilter": "",
  "contentReplacements": [
    {
      "find": "TODO",
      "replace": "DONE",
      "isRegex": false
    }
  ]
}
```

## Presets

Content replacement configurations can be saved and loaded as presets, just like other modes. Presets store the scope, filters, and all replacement pairs.
