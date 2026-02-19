---
slug: /
title: Batch Properties Manipulator
---

<div align="center">

# Batch Properties Manipulator

![Release](https://img.shields.io/github/v/release/Real1tyy/Batch-Properties-Manipulator?label=Latest%20Release&style=for-the-badge)
![License](https://img.shields.io/github/license/Real1tyy/Batch-Properties-Manipulator?style=for-the-badge)
![Obsidian](https://img.shields.io/badge/obsidian-plugin-purple.svg?style=for-the-badge)

**Bulk edit, delete, and transform frontmatter properties across folders or your entire Obsidian vault — with full undo/redo and a diff preview.**

</div>

---

## What is Batch Properties Manipulator?

Batch Properties Manipulator is an Obsidian plugin that lets you modify frontmatter properties across many files at once. Instead of opening each file individually, you right-click a folder, define your operations, preview the changes, and apply them — all in seconds.

---

## Core Features

### Scope & Filters

Target a specific folder, include subfolders, or operate on the entire vault. Narrow results with filename, frontmatter, and content filters using JavaScript expressions. [Learn more →](./features/scope-and-filters)

### Property Analysis

Scan matched files to see property frequency, shared values, and a paginated file list with hover previews. [Learn more →](./features/property-analysis)

### Edit Properties

Three operation types that run in order: **Delete** properties by name, **Set/Add** properties with typed values (string, number, boolean, list, date, datetime, JSON), and **Transform** properties with custom JavaScript. [Learn more →](./features/edit-properties)

### Delete Files

Bulk-delete files matching your scope and filters. Two-step confirmation, progress tracking, and full undo support. [Learn more →](./features/delete-files)

### Preview & Diff

Run operations in dry-run mode. See a color-coded per-file diff of every property that will be added, modified, or deleted before committing. [Learn more →](./features/preview-and-diff)

### Undo & Redo

Every batch operation is fully undoable. Session-scoped undo/redo stacks with configurable history depth. [Learn more →](./features/undo-redo)

### History

Review all past batch runs, inspect their diffs, and undo any of them individually. [Learn more →](./features/history)

### Minimized Modal

Close the modal without losing your work. All inputs are preserved and can be restored from the command palette. [Learn more →](./features/minimized-modal)

---

## Quick Start

1. Right-click any folder in the Obsidian file explorer
2. Choose **"Bulk Edit Properties"**
3. Pick a tab: **Edit Properties** to modify frontmatter, or **Delete Files** to remove files in bulk
4. Set your scope and optional filters
5. Click **Analyze** to preview which files match
6. For Edit Properties: fill in operations, click **Preview**, then **Apply**
7. For Delete Files: review the file list, then **Delete**

[Full quick start guide →](./quickstart)

---

## Documentation

- [Installation](./installation) — How to install the plugin
- [Quick Start](./quickstart) — Step-by-step walkthrough
- [Features](./features/overview) — All features documented
- [Commands](./commands) — Command palette commands and folder context menu
- [Configuration](./configuration) — Settings reference
- [FAQ](./faq) — Common questions and answers
- [Support](./support) — How to get help or support development
- [Changelog](./changelog) — Release history

---

## Help Shape the Future

Have an idea or a bug to report? Open an issue on [GitHub](https://github.com/Real1tyy/Batch-Properties-Manipulator/issues).
