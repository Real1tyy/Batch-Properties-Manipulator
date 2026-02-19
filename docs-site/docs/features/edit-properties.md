---
sidebar_position: 4
---

# Edit Properties

The **Edit Properties** tab provides three operation types for modifying frontmatter across matched files. All three run in a fixed order: **Delete** → **Set/Add** → **Transform**.

Each section is collapsible and starts collapsed. Expand the sections you need.

## Delete Properties

Remove frontmatter keys from matched files.

Click **Add** to add a delete entry. Each entry has:

- **Property name** — the frontmatter key to target
- **Delete mode** — choose between two modes:

| Mode                    | Behavior                                                                                                              |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------- |
| Delete property         | Removes the key entirely from frontmatter                                                                             |
| Remove values from list | Removes specific values from a list property without deleting the key. If the list becomes empty, the key is deleted. |

When using "Remove values from list" mode, a dynamic list of value inputs appears where you specify which items to remove from the list.

You can add multiple delete entries to remove several properties in one batch.

## Set / Add Properties

Add new properties or overwrite existing ones with a fixed value.

Click **Add** to add a key-value pair. Each entry has:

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

You can add multiple set entries to write several properties in one batch.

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

1. **Delete** — properties are removed first
2. **Set/Add** — new values are written
3. **Transform** — JavaScript runs on the result of steps 1 and 2

This means a transform can reference properties that were just set, and will not see properties that were deleted.

## Next Steps

- [Preview & Diff](./preview-and-diff) — Review changes before applying
- [Scope & Filters](./scope-and-filters) — Control which files are targeted
