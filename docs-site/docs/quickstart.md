---
sidebar_position: 3
---

# Quick Start

Get started with Batch Properties Manipulator in a few steps.

## Open the Modal

**From a folder** — Right-click any folder in the file explorer and choose **Bulk Edit Properties**. The modal opens with the folder pre-filled as the scope.

**From the command palette** — Run **Open batch operations**. The modal opens scoped to the entire vault.

## Edit Properties

1. Set your [scope](./features/scope-and-filters) — type a folder path or leave blank for the whole vault
2. Optionally add [filters](./features/scope-and-filters#filters) to narrow which files are affected
3. Click **Analyze** to see how many files match and inspect their properties
4. Expand the operation sections you need:
   - **Delete Properties** — remove frontmatter keys
   - **Set / Add Properties** — add or overwrite key-value pairs
   - **JavaScript Transform** — run custom logic on each file's frontmatter
5. Click **Preview** to see a [color-coded diff](./features/preview-and-diff) of every change
6. Click **Apply** to commit the changes

## Delete Files

1. Switch to the **Delete Files** tab
2. Set your scope and filters
3. Click **Analyze** — required before deletion
4. Review the file list
5. Click **Delete N files** → **Confirm Delete**

## Undo a Mistake

Run **Undo last batch operation** from the command palette, or open the [History](./features/history) modal to undo any past operation.

## Next Steps

- [Scope & Filters](./features/scope-and-filters) — Fine-tune which files are targeted
- [Edit Properties](./features/edit-properties) — All operation types in detail
- [Configuration](./configuration) — Adjust history and concurrency settings
