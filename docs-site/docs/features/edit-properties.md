---
sidebar_position: 4
---

# Edit Properties

The **Edit Properties** tab provides three ways to modify frontmatter across matched files. Operations execute in a fixed order: **Delete** → **Set** → **Transform**.

## Analyze First

Click the prominent **Analyze** button to scan matched files. The analysis table shows every property found, how many files contain it, and whether its value is shared or varies.

When you open the modal from a folder's right-click menu, analysis runs automatically — the properties table is ready as soon as the modal appears. The Scope and Filter sections start collapsed since the folder is already set; expand them if you need to adjust.

## Interactive Property Actions

Once the analysis table is populated, right-click any property row to open a context menu with the following options:

| Action              | What it does                                                                                                      |
| ------------------- | ----------------------------------------------------------------------------------------------------------------- |
| **Delete property** | Marks the property for deletion. The row shows strikethrough styling and the Action column displays "Delete".     |
| **Set value...**    | Opens a modal where you choose a value type and enter a value. The Action column displays a preview of the value. |
| **Clear action**    | Removes any pending action from the property (only shown if an action is set).                                    |

The **Action** column in the table shows the current state of each property:

- **—** — no action pending
- **Delete** — property will be removed (row is dimmed with strikethrough)
- **Set: value** — property will be set to the displayed value

You can change an action at any time by right-clicking again. All actions support undo/redo.

### Set Value Modal

When you choose "Set value..." from the context menu, a modal opens with:

- **Type dropdown** — String, Number, Boolean, List, Date, Datetime, or Object (JSON)
- **Value input** — changes based on the selected type (text input, number input, checkbox, list editor, date picker, or JSON textarea)

If you previously set a value for that property, the modal pre-populates with the existing values.

## Add New Properties

The **Add New Properties** section is for properties that don't appear in the analysis table — i.e., properties you want to create on files that don't have them yet.

Click **+ Add pair** to add an entry. Each entry has:

- **Key** — the frontmatter property name
- **Value type** — determines the input control and how the value is stored:

| Type          | Input             | Notes                                                                                |
| ------------- | ----------------- | ------------------------------------------------------------------------------------ |
| String        | Text input        | Stored as-is                                                                         |
| Number        | Number input      | Stored as a numeric value                                                            |
| Boolean       | Checkbox          | Shows a live "true" / "false" label                                                  |
| List          | Dynamic item list | **Replace** mode overwrites the existing list; **Append** mode adds items to the end |
| Date          | Date picker       | Stored in `YYYY-MM-DD` format                                                        |
| Datetime      | Datetime picker   | Stored in `YYYY-MM-DDTHH:mm` format                                                  |
| Object (JSON) | Textarea          | Must be valid JSON. Invalid JSON shows a notice and skips that pair.                 |

To modify existing properties, right-click them in the analysis table above instead.

## JavaScript Transform

Write a custom function body that receives the full frontmatter object and returns the modified version.

The function receives one parameter:

- `properties` — a deep clone of the file's complete frontmatter object

The function must `return` the modified object. If it returns `null`, `undefined`, or a non-object value, the file is skipped with an error.

```javascript
// Rename a property
properties.newName = properties.oldName;
delete properties.oldName;
return properties;
```

```javascript
// Conditionally update values
if (properties.status === "draft") {
  properties.status = "published";
  properties.publishedAt = new Date().toISOString().slice(0, 10);
}
return properties;
```

```javascript
// Add a tag to an existing list
if (Array.isArray(properties.tags)) {
  properties.tags.push("reviewed");
} else {
  properties.tags = ["reviewed"];
}
return properties;
```

**Limitations:**

- No network access (`fetch`, `XMLHttpRequest`)
- No `require` or `import`
- Errors in the transform skip that file; other files are still processed

## Operation Order

When multiple operation types are used together, they always execute in this order:

1. **Delete** — properties marked for deletion in the analysis table are removed first
2. **Set** — values set via the analysis table and new properties from the Add section are written
3. **Transform** — JavaScript runs on the result of steps 1 and 2

This means a transform can reference properties that were just set, and will not see properties that were deleted.

## Next Steps

- [Preview & Diff](./preview-and-diff) — Review changes before applying
- [Scope & Filters](./scope-and-filters) — Control which files are targeted
