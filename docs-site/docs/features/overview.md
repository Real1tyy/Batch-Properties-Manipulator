---
sidebar_position: 1
---

# Features Overview

Batch Properties Manipulator provides tools for bulk frontmatter editing, file deletion, and property analysis across your Obsidian vault. This page serves as an index — click any feature to see its full documentation.

---

## Core Operations

### [Scope & Filters](./scope-and-filters)

Control which files are affected by your operations. Target a specific folder, include subfolders, or operate on the entire vault. Refine with filename, frontmatter, and content filters using JavaScript expressions.

### [Property Analysis](./property-analysis)

Scan matched files to see how many match your filters, which properties exist across them, their frequency, and shared values. Includes a paginated file list with hover previews.

### [Edit Properties](./edit-properties)

Three operation types that run in order: **Delete** properties by name, **Set/Add** properties with typed values, and **Transform** properties with custom JavaScript.

### [Delete Files](./delete-files)

Bulk-delete files that match your scope and filters. Two-step confirmation, progress tracking, and full undo support — deleted files are restored from stored content.

---

## Safety & Review

### [Preview & Diff](./preview-and-diff)

Run operations in dry-run mode to see a color-coded per-file diff of every property change before committing.

### [Undo & Redo](./undo-redo)

Every batch operation is fully undoable. Session-scoped undo/redo stacks with configurable history depth.

### [History](./history)

Review all past batch runs in the current session, inspect their diffs, and undo any of them individually.

---

## Workflow

### [Minimized Modal](./minimized-modal)

Close the modal without losing your work. All inputs are preserved and can be restored from the command palette.

### [Commands](../commands)

Five commands available from the command palette: open modal, undo, redo, history, and restore minimized modal.

### [Configuration](../configuration)

Settings for history depth and file operation concurrency.
