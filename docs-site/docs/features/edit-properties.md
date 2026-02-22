---
sidebar_position: 4
---

# Edit Properties

The **Edit Properties** tab lets you delete, set, and transform frontmatter properties across all matched files in a single operation. Actions execute in a fixed order: **Delete** → **Set / Transform**.

## Analyze First

Click the prominent **Analyze** button to scan matched files. The analysis table shows every property found, how many files contain it, and whether its value is shared or varies.

When you open the modal from a folder's right-click menu, analysis runs automatically — the properties table is ready as soon as the modal appears. The Scope and Filter sections start collapsed since the folder is already set; expand them if you need to adjust.

## Interactive Property Actions

Once the analysis table is populated, right-click any property row to open a context menu with the following options:

| Action              | What it does                                                                                                                                                            |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Delete property** | Marks the property for deletion. The row shows strikethrough styling and the Action column displays "Delete".                                                           |
| **Set value...**    | Opens a modal where you choose a value type and enter a literal value. The Action column displays a preview of the value.                                               |
| **Transform...**    | Opens a modal where you write an expression that computes the new value from other frontmatter properties. The Action column displays the expression with a `ƒ` prefix. |
| **Clear action**    | Removes any pending action from the property (only shown if an action is set).                                                                                          |

The **Action** column in the table shows the current state of each property:

- **—** — no action pending
- **Delete** — property will be removed (row is dimmed with strikethrough)
- **Set: value** — property will be set to the displayed value (same value for every file)
- **ƒ expression** — property will be computed from the expression (different value per file)

You can change an action at any time by right-clicking again. All actions support undo/redo.

### Delete Property

Marks the property for removal from every matched file. The row is visually dimmed with a strikethrough to show the pending delete.

**Use when:** you want to clean up a property that is no longer needed, rename a property (delete old + set new), or strip metadata before sharing notes.

**Examples:**

| Scenario                                   | Steps                                                                                       |
| ------------------------------------------ | ------------------------------------------------------------------------------------------- |
| Remove the `draft` property from all files | Right-click `draft` → **Delete property**                                                   |
| Rename `category` to `type`                | Right-click `category` → **Delete property**, then add `type` via Set or Add New Properties |
| Clean up a deprecated `old_status` field   | Right-click `old_status` → **Delete property**                                              |

### Set Value Modal

When you choose "Set value..." from the context menu, a modal opens with:

- **Type dropdown** — String, Number, Boolean, List, Date, Datetime, or Object (JSON)
- **Value input** — changes based on the selected type (text input, number input, checkbox, list editor, date picker, or JSON textarea)

If you previously set a value for that property, the modal pre-populates with the existing values.

**Use when:** you want to set the **same literal value** on every matched file — a fixed string, a specific number, a static date, etc.

**Examples:**

| Scenario                           | Type           | Value                                |
| ---------------------------------- | -------------- | ------------------------------------ |
| Mark all matched files as reviewed | String         | `reviewed`                           |
| Set a default priority             | Number         | `1`                                  |
| Flag files as published            | Boolean        | `true`                               |
| Overwrite tags with a fixed set    | List (Replace) | `["archive", "2024"]`                |
| Set a review date                  | Date           | `2026-02-22`                         |
| Attach structured metadata         | Object (JSON)  | `{"source": "import", "version": 2}` |

### Transform Modal

When you choose "Transform..." from the context menu, a modal opens where you write a single expression that computes the property's new value. All frontmatter properties from the current file are available as variables.

**Use when:** the new value **depends on other properties in the same file** — sums, concatenations, conditionals, list operations, etc. Every file gets its own computed result.

For example, to set `total` to the sum of three counters:

```
readCount + listenCount + watchedCount
```

See [Transform Expressions](#transform-expressions) below for full syntax, rules, and examples.

## Add New Properties

The **Add New Properties** section is for properties that don't appear in the analysis table — i.e., properties you want to create on files that don't have them yet.

Click **+ Add pair** to add an entry. Each entry has:

- **Key** — the frontmatter property name
- **Value type** — determines the input control and how the value is stored

| Type              | Input                                        | Stored as                 | When to use                                                                                |
| ----------------- | -------------------------------------------- | ------------------------- | ------------------------------------------------------------------------------------------ |
| **String**        | Text input                                   | Text value as-is          | Labels, statuses, categories, descriptions                                                 |
| **Number**        | Number input                                 | Numeric value             | Counts, scores, priorities, amounts                                                        |
| **Boolean**       | Checkbox with true/false label               | `true` or `false`         | Flags, toggles — reviewed, published, archived                                             |
| **List**          | Dynamic item editor with Replace/Append mode | YAML list                 | Tags, categories, participants. **Replace** overwrites; **Append** adds to end             |
| **Date**          | Date picker                                  | `YYYY-MM-DD` string       | Due dates, created dates, review dates                                                     |
| **Datetime**      | Datetime picker                              | `YYYY-MM-DDTHH:mm` string | Timestamps with time component                                                             |
| **Object (JSON)** | Textarea                                     | Parsed JSON object        | Nested/structured data. Must be valid JSON; invalid JSON shows a notice and skips the pair |
| **Transform**     | Monospace text input                         | Computed per-file         | Value depends on other properties. See [Transform Expressions](#transform-expressions)     |

**Examples:**

| Key           | Type          | Value / Expression                                                              | Result                              |
| ------------- | ------------- | ------------------------------------------------------------------------------- | ----------------------------------- |
| `status`      | String        | `draft`                                                                         | Every file gets `status: draft`     |
| `priority`    | Number        | `1`                                                                             | Every file gets `priority: 1`       |
| `reviewed`    | Boolean       | checked                                                                         | Every file gets `reviewed: true`    |
| `tags`        | List (Append) | `review`, `2024`                                                                | Adds two tags to existing lists     |
| `due`         | Date          | `2026-03-01`                                                                    | Every file gets `due: 2026-03-01`   |
| `total`       | Transform     | `readCount + listenCount`                                                       | Each file gets its own computed sum |
| `mainContact` | Transform     | `Array.isArray(Participants) && Participants.length > 0 ? Participants[0] : ''` | First participant, or empty string  |

To modify existing properties, right-click them in the analysis table instead.

## Transform Expressions {#transform-expressions}

Transform expressions let you compute a property's value from other frontmatter properties using a single JavaScript expression. No `return` keyword, no function body, no variable assignments — just the expression itself.

### How It Works

1. The plugin reads the current file's frontmatter
2. Every property name becomes a JavaScript variable (e.g., `readCount`, `status`, `tags`)
3. Your expression is evaluated using those variables
4. The result becomes the new value for the target property
5. This repeats for every matched file — each file gets its own computed value

### Syntax Rules

- Write a **single expression**, not a statement or function body
- **No** `return` keyword
- **No** semicolons
- **No** variable declarations (`let`, `const`, `var`)
- **No** assignments (`=`)
- All standard JavaScript operators work: `+`, `-`, `*`, `/`, `%`, `===`, `!==`, `>`, `<`, `&&`, `||`, `?:`, etc.
- All standard JavaScript methods work: `.length`, `.includes()`, `.toUpperCase()`, `.slice()`, `Array.isArray()`, `Math.round()`, etc.

### When to Use Transform vs Set

| Situation                                                 | Use                 |
| --------------------------------------------------------- | ------------------- |
| Same value for every file (e.g., set status to "done")    | **Set**             |
| Value depends on other properties (e.g., sum of counters) | **Transform**       |
| Static date, number, or string                            | **Set**             |
| Conditional value based on another property               | **Transform**       |
| Fixed list of tags                                        | **Set** (List type) |
| Computed from existing list (e.g., count of items)        | **Transform**       |

### Examples

#### Arithmetic

```
readCount + listenCount + watchedCount
```

Sum multiple numeric properties into a total.

```
price * quantity
```

Multiply two numbers.

```
Math.round(score * 100) / 100
```

Round a decimal to two places.

```
wordCount > 0 ? Math.ceil(wordCount / 200) : 0
```

Estimate reading time in minutes from word count.

#### Strings

```
firstName + ' ' + lastName
```

Concatenate two properties with a space.

```
title + ' (' + category + ')'
```

Build a display string from multiple properties.

```
title.toLowerCase()
```

Convert to lowercase.

```
title.slice(0, 50)
```

Truncate to 50 characters.

```
typeof subtitle === 'string' && subtitle.length > 0 ? subtitle : title
```

Use subtitle if it exists, otherwise fall back to title.

#### Conditionals

```
status === 'draft' ? 'in-progress' : status
```

Change only draft status, leave others untouched.

```
priority > 3
```

Returns `true` or `false` — creates a boolean flag from a numeric threshold.

```
wordCount > 1000 ? 'long' : wordCount > 300 ? 'medium' : 'short'
```

Categorize by word count with nested ternary.

```
category || 'uncategorized'
```

Fallback value when a property is empty/undefined.

#### Lists

```
Array.isArray(tags) ? tags.length : 0
```

Count items in a list property.

```
Array.isArray(Participants) && Participants.length > 0 ? Participants[0] : ''
```

Get the first item from a list, or empty string if the list is empty.

```
Array.isArray(items) ? items.slice(0, 3) : items
```

Keep only the first 3 items from a list.

```
Array.isArray(tags) ? tags.includes('important') : false
```

Check if a list contains a specific value (returns boolean).

```
Array.isArray(tags) ? tags.join(', ') : ''
```

Convert a list to a comma-separated string.

#### Combining Multiple Properties

```
[firstName, lastName].filter(Boolean).join(' ')
```

Join non-empty name parts with a space.

```
(readCount || 0) + (listenCount || 0) + (watchedCount || 0)
```

Sum with fallback to 0 for missing/undefined properties.

```
typeof rating === 'number' && typeof difficulty === 'number' ? rating / difficulty : null
```

Safe division that returns null if either property is missing.

### Limitations

- **No network access** — `fetch`, `XMLHttpRequest`, and similar APIs are not available
- **No imports** — `require` and `import` are not available
- **No side effects** — assignments and mutations have no effect; only the expression's return value is used
- **Error handling** — if an expression throws an error on a particular file (e.g., calling `.length` on `undefined`), that file is skipped and other files continue processing
- **Property names with special characters** — property names with spaces or hyphens are automatically sanitized to valid JavaScript variable names. Use the exact property name as it appears in your frontmatter; the plugin handles the mapping.

### Tips

- Use `Array.isArray(prop)` before calling list methods to avoid errors on files where the property isn't a list
- Use `|| defaultValue` or the ternary operator to handle missing/undefined properties gracefully
- Use `typeof prop === 'number'` or `typeof prop === 'string'` to guard against unexpected types
- Test with **Preview** before applying — the diff view shows exactly what each file will get

## Operation Order

When multiple operation types are used together, they always execute in this order:

1. **Delete** — properties marked for deletion in the analysis table are removed first
2. **Set / Transform** — literal values are written and transform expressions are evaluated

Transforms see the current frontmatter state **after deletes**, so they can reference properties that still exist but will not see properties that were deleted. This means you can safely delete a property and create a new one derived from it in the same operation — just make sure the transform references the original property name (which is still available during evaluation since deletes and sets are processed file-by-file in sequence).

## Next Steps

- [Preview & Diff](./preview-and-diff) — Review changes before applying
- [Scope & Filters](./scope-and-filters) — Control which files are targeted
