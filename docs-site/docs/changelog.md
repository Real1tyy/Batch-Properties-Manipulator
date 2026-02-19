---
sidebar_position: 5
---

# Changelog

All notable changes to Batch Properties Manipulator will be documented here.

---

## 0.1.0 - 2026-02-19

### Added

- **Delete Files mode**: A new tab in the batch operations modal lets you delete matched files in bulk. Use scope and filter settings to select files, preview the list, and confirm deletion. Fully undoable — deleted files can be restored via the Undo command or the History modal.
- **Simplified filter expressions**: Filters now use expression syntax — no `return` keyword needed. Frontmatter filter: property names are available directly as variables (e.g. `status === 'draft'`). Filename filter: use `includes()`, `startsWith()`, `endsWith()`, and `matches(/regex/)` directly (e.g. `startsWith('2024-') && includes('draft')`).

- **Folder context menu**: Right-click any folder in the file explorer to open the "Bulk Edit Properties" modal.
- **Delete operation**: Remove one or more frontmatter properties by name from all files in scope.
- **Set / Add operation**: Add or overwrite frontmatter key-value pairs across all files in scope. Values are automatically parsed into their correct types (number, boolean, array, object, string).
- **JavaScript transform**: Write a custom function body that receives the full frontmatter object and returns the modified version. Supports arbitrary JS logic.
- **Scope selector**: Choose between the right-clicked folder (with or without subfolders) or the entire vault.
- **Preview diff**: Run operations in dry-run mode and view a per-file before/after diff before committing.
- **Undo / Redo**: Every batch is wrapped in a MacroCommand and pushed to a session-scoped undo stack. Reverse or re-apply via command palette.
- **History modal**: View all past batch runs for the session, inspect their diffs, and undo them.
- **Settings tab**: Access history and clear the session history from the plugin settings page.
