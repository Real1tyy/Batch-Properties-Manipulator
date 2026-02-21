---
sidebar_position: 2
---

# Scope & Filters

Control which files your batch operations affect. Scope defines the folder boundary; filters narrow within that boundary.

## Scope

The **Directory** field at the top of the modal sets the folder scope.

| Scope               | How to set                                   | What it targets                            |
| ------------------- | -------------------------------------------- | ------------------------------------------ |
| Entire vault        | Leave directory blank or enter `/`           | Every markdown file in your vault          |
| Single folder       | Type a vault-relative folder path            | Files directly in that folder              |
| Folder + subfolders | Type a path and check **Include subfolders** | Files in the folder and all nested folders |

When you open the modal from a folder's right-click menu, the directory is pre-filled with that folder's path.

The **Include subfolders** checkbox only appears when a directory path is set.

## Filters

Three independent filters refine which files within the scope are selected. All active filters are ANDed — a file must pass every filter to be included.

Each filter is a JavaScript expression. Write the expression directly — no `return` keyword needed.

### Filename Filter

Matches against file names and paths.

**Available functions and variables:**

| Function / Variable  | Description                                                |
| -------------------- | ---------------------------------------------------------- |
| `includes('text')`   | File name contains text                                    |
| `startsWith('text')` | File name starts with text                                 |
| `endsWith('text')`   | File name ends with text                                   |
| `matches(/regex/)`   | File name matches a regular expression                     |
| `fileName`           | The full file name (e.g., `My Note.md`)                    |
| `filePath`           | The vault-relative file path (e.g., `Projects/My Note.md`) |

**Examples:**

```javascript
startsWith("2024-") && includes("draft");
endsWith(".md") && !includes("template");
matches(/^\d{4}-\d{2}-\d{2}/);
```

### Frontmatter Filter

Matches against frontmatter property values. Property names are available directly as variables.

**Examples:**

```javascript
status === "draft";
status === "draft" && category !== undefined;
priority > 3;
Array.isArray(tags) && tags.includes("work");
typeof author !== "undefined";
```

### Content Filter

Matches against the full text content of each file. This filter reads each file's content, so it is slower than filename and frontmatter filters.

**Available functions and variables:**

| Function / Variable  | Description                          |
| -------------------- | ------------------------------------ |
| `includes('text')`   | Content contains text                |
| `startsWith('text')` | Content starts with text             |
| `endsWith('text')`   | Content ends with text               |
| `matches(/regex/)`   | Content matches a regular expression |
| `content`            | The raw file content as a string     |

**Examples:**

```javascript
includes("TODO") && !includes("DONE");
matches(/^#{2}\s+Meeting/m);
```

## Combining Filters

All three filters are ANDed. For example, setting a filename filter of `startsWith('2024-')` and a frontmatter filter of `status === 'draft'` matches only files whose names start with "2024-" AND whose `status` property equals "draft".

## Next Steps

- [Property Analysis](./property-analysis) — Analyze which files match and inspect their properties
- [Edit Properties](./edit-properties) — Define operations on matched files
- [Delete Files](./delete-files) — Bulk-delete matched files
