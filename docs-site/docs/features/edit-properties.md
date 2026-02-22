---
sidebar_position: 4
---

# Edit Properties

The **Edit Properties** tab provides three ways to modify frontmatter across matched files. Operations execute in a fixed order: **Delete** → **Set / Transform**.

## Analyze First

Click the prominent **Analyze** button to scan matched files. The analysis table shows every property found, how many files contain it, and whether its value is shared or varies.

When you open the modal from a folder's right-click menu, analysis runs automatically — the properties table is ready as soon as the modal appears. The Scope and Filter sections start collapsed since the folder is already set; expand them if you need to adjust.

## Interactive Property Actions

Once the analysis table is populated, right-click any property row to open a context menu with the following options:

| Action              | What it does                                                                                                                                                            |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Delete property** | Marks the property for deletion. The row shows strikethrough styling and the Action column displays "Delete".                                                           |
| **Set value...**    | Opens a modal where you choose a value type and enter a value. The Action column displays a preview of the value.                                                       |
| **Transform...**    | Opens a modal where you write an expression that computes the new value from other frontmatter properties. The Action column displays the expression with a `ƒ` prefix. |
| **Clear action**    | Removes any pending action from the property (only shown if an action is set).                                                                                          |

The **Action** column in the table shows the current state of each property:

- **—** — no action pending
- **Delete** — property will be removed (row is dimmed with strikethrough)
- **Set: value** — property will be set to the displayed value
- **ƒ expression** — property will be computed from the expression

You can change an action at any time by right-clicking again. All actions support undo/redo.

### Set Value Modal

When you choose "Set value..." from the context menu, a modal opens with:

- **Type dropdown** — String, Number, Boolean, List, Date, Datetime, or Object (JSON)
- **Value input** — changes based on the selected type (text input, number input, checkbox, list editor, date picker, or JSON textarea)

If you previously set a value for that property, the modal pre-populates with the existing values.

### Transform Modal

When you choose "Transform..." from the context menu, a modal opens where you write a single expression that computes the property's new value. All frontmatter properties from the current file are available as variables.

For example, to set `total` to the sum of three counters:

```
readCount + listenCount + watchedCount
```

The expression is evaluated per-file, so each file gets a value computed from its own frontmatter.

## Add New Properties

The **Add New Properties** section is for properties that don't appear in the analysis table — i.e., properties you want to create on files that don't have them yet.

Click **+ Add pair** to add an entry. Each entry has:

- **Key** — the frontmatter property name
- **Value type** — determines the input control and how the value is stored:

| Type          | Input                | Notes                                                                                |
| ------------- | -------------------- | ------------------------------------------------------------------------------------ |
| String        | Text input           | Stored as-is                                                                         |
| Number        | Number input         | Stored as a numeric value                                                            |
| Boolean       | Checkbox             | Shows a live "true" / "false" label                                                  |
| List          | Dynamic item list    | **Replace** mode overwrites the existing list; **Append** mode adds items to the end |
| Date          | Date picker          | Stored in `YYYY-MM-DD` format                                                        |
| Datetime      | Datetime picker      | Stored in `YYYY-MM-DDTHH:mm` format                                                  |
| Object (JSON) | Textarea             | Must be valid JSON. Invalid JSON shows a notice and skips that pair.                 |
| Transform     | Monospace text input | An expression evaluated per-file with all frontmatter properties as variables.       |

To modify existing properties, right-click them in the analysis table above instead.

## Transform Expressions {#transform-expressions}

Transform expressions let you compute a property's value from other frontmatter properties without writing a full JavaScript function. Write a single expression — no `return`, no function body, no assignments needed.

All frontmatter property names from each file are available as variables. The expression is evaluated once per file, using that file's current frontmatter values (after any delete operations have run).

### Examples

```
readCount + listenCount + watchedCount
```

Sums three numeric properties.

```
tags.length
```

Gets the number of items in a list property.

```
status === 'draft' ? 'in-progress' : status
```

Conditional logic using the ternary operator.

```
title + ' (' + category + ')'
```

String concatenation from multiple properties.

**Limitations:**

- No network access (`fetch`, `XMLHttpRequest`)
- No `require` or `import`
- Errors in the expression skip that file; other files are still processed

## Operation Order

When multiple operation types are used together, they always execute in this order:

1. **Delete** — properties marked for deletion in the analysis table are removed first
2. **Set / Transform** — literal values are written and transform expressions are evaluated. Transforms see the current frontmatter state (after deletes), so they can reference properties that still exist but will not see deleted ones.

## Next Steps

- [Preview & Diff](./preview-and-diff) — Review changes before applying
- [Scope & Filters](./scope-and-filters) — Control which files are targeted
