---
sidebar_position: 9
---

# FAQ

## General

### Does it work on mobile?

Yes. The plugin has no desktop-only APIs and should work on mobile Obsidian. If you encounter issues, please [open an issue](https://github.com/Real1tyy/Batch-Properties-Manipulator/issues).

### Is it free?

Yes. Batch Properties Manipulator is completely free and open source under the AGPL-3.0 license.

### Will it modify files I don't want it to?

The plugin only modifies files that match the [scope](./features/scope-and-filters#scope) you select. Use [Preview](./features/preview-and-diff) before applying to see exactly which files and properties will change. Nothing is committed until you click **Apply**.

---

## Operations

### What value types can I set with "Set / Add Properties"?

Seven types are supported: String, Number, Boolean, List (with Replace or Append modes), Date, Datetime, and Object (JSON). See [Edit Properties](./features/edit-properties#set--add-properties) for details.

### Can the transform function access external APIs?

No. The transform runs synchronously via `new Function()` in the renderer process. Network calls, `require`, and `import` are not available.

### What happens if my transform throws an error?

If the transform throws, that file is skipped and an error is recorded. The rest of the files are still processed. You'll see a notice at the end with how many files failed.

### Can I combine Delete, Set, and Transform operations?

Yes. All three operation types run in order: Delete → Set → Transform. You can mix any combination in a single batch. See [Edit Properties](./features/edit-properties#operation-order).

### What does the content filter do?

The [content filter](./features/scope-and-filters#content-filter) matches against the raw text content of each file. It supports `includes()`, `startsWith()`, `endsWith()`, `matches(/regex/)`, and the `content` variable. It is slower than filename and frontmatter filters because it reads each file.

---

## Undo / Redo

### How far back can I undo?

Up to the configured history limit (default: 20) per session. Adjustable in [settings](./configuration#history). History is in-memory and does not persist across Obsidian restarts.

### Can I undo only part of a batch?

No. Each batch is a single undoable unit. Undo reverses all changes from that batch at once. See [Undo & Redo](./features/undo-redo).

### What happens if I delete a file after a batch, then try to undo?

Files that no longer exist are skipped during undo. A warning is logged to the console.

### Can I undo file deletions?

Yes. Deleted files' contents are stored in memory. Undo recreates them at their original paths. See [Delete Files](./features/delete-files#undo).

---

## Troubleshooting

### The "Bulk Edit Properties" menu item doesn't appear

Make sure the plugin is enabled in Settings → Community Plugins. The item only appears on folders — right-click a folder (not a file) in the file explorer.

### Preview shows no changes

All operations may have been no-ops for all files in scope (e.g., deleting a key that doesn't exist, or setting a value that's already set). Check your operations and [scope](./features/scope-and-filters).

### The delete button is disabled

You must click **Analyze** before the Delete Files tab allows deletion. See [Delete Files](./features/delete-files#workflow).
