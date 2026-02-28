---
sidebar_position: 11
---

# JSON Form Filler

Fill the batch operation form by pasting a JSON object — no API key required. This gives you direct control over every field and lets you save, share, and reuse JSON templates.

## How to Use

1. Open the batch operations modal.
2. Click the **JSON** button in the header bar (left of the undo/redo buttons).
3. A new modal opens with a textarea for your JSON.
4. Click **Show Schema** to see an annotated example of the expected format.
5. Paste or type your JSON, then click **Fill Form** (or **Fill Filters** in Delete Files / Order Properties tabs).

The JSON is validated before applying. If there are syntax errors or missing required fields, you'll see an error message.

## Schema

The expected JSON format depends on the active tab.

### Edit Properties tab

Full schema with filters and operations:

```json
{
  "filenameFilter": "",
  "frontmatterFilter": "status === 'draft'",
  "contentFilter": "",
  "deleteProperties": [
    {
      "key": "oldTag",
      "deleteMode": "property",
      "valuesToRemove": []
    }
  ],
  "setProperties": [
    {
      "key": "status",
      "valueType": "string",
      "value": "reviewed",
      "listMode": "replace",
      "transformExpression": ""
    }
  ]
}
```

### Delete Files / Order Properties tabs

Scope-only schema with filters:

```json
{
  "filenameFilter": "startsWith('2025-')",
  "frontmatterFilter": "",
  "contentFilter": ""
}
```

The `folderPath` and `includeSubfolders` values are automatically injected from the current modal state — you don't need to include them in the JSON.

## Field Reference

### Filters

| Field               | Description                                                                                                                                    |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- | --- | ------------------------------ |
| `filenameFilter`    | Expression on the filename. Methods: `includes()`, `startsWith()`, `endsWith()`, `matches(/regex/)`. Variable: `filePath`. Chain with `&&` / ` |     | `. Empty string if not needed. |
| `frontmatterFilter` | Expression using property names as variables. Chain with `&&` / `                                                                              |     | `. Empty string if not needed. |
| `contentFilter`     | Expression on the note body. Same methods as `filenameFilter`. Empty string if not needed.                                                     |

### Delete Properties

Array of objects, each with:

| Field            | Description                                                                                |
| ---------------- | ------------------------------------------------------------------------------------------ |
| `key`            | Property name to delete or remove values from.                                             |
| `deleteMode`     | `"property"` to delete the entire key, `"values"` to remove specific values from a list.   |
| `valuesToRemove` | Array of strings to remove when `deleteMode` is `"values"`. Empty array when `"property"`. |

### Set Properties

Array of objects, each with:

| Field                 | Description                                                                                                                                                   |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `key`                 | Property name to set.                                                                                                                                         |
| `valueType`           | One of: `"string"`, `"number"`, `"boolean"`, `"list"`, `"date"`, `"datetime"`, `"object"`.                                                                    |
| `value`               | Value as a string. For number: `"42"`. For boolean: `"true"`. For list: `'["a","b"]'`. For date: `"2024-01-15"`. Empty string if using `transformExpression`. |
| `listMode`            | `"replace"` to overwrite, `"append"` to add to existing. Use `"replace"` for non-list types.                                                                  |
| `transformExpression` | A JavaScript expression evaluated per-file with frontmatter properties as variables. Empty string if using `value`.                                           |

Each set property must use **either** `value` **or** `transformExpression`, never both.

## Tips

- Comments (`// ...`) in the JSON are stripped before parsing, so you can annotate your templates.
- Use the **Show Schema** button inside the modal as a quick reference.
- You can save JSON templates as text files and paste them whenever you need to repeat a batch operation.
