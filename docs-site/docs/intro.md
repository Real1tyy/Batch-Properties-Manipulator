---
slug: /
title: Batch Properties Manipulator
---

<div align="center">

# Batch Properties Manipulator

![Release](https://img.shields.io/github/v/release/Real1tyy/BatchPropertiesManipulator?label=Latest%20Release&style=for-the-badge)
![License](https://img.shields.io/github/license/Real1tyy/BatchPropertiesManipulator?style=for-the-badge)
![Obsidian](https://img.shields.io/badge/obsidian-plugin-purple.svg?style=for-the-badge)

**Bulk edit, delete, and transform frontmatter properties across folders or your entire Obsidian vault — with full undo/redo and a diff preview.**

</div>

---

## What is Batch Properties Manipulator?

Batch Properties Manipulator is an Obsidian plugin that lets you modify frontmatter properties across many files at once. Instead of opening each file individually, you right-click a folder, define your operations, preview the changes, and apply them — all in seconds.

---

## Core Features

### 📁 Delete Files

Bulk-delete files that match your scope and filter criteria. Switch to the **Delete Files** tab, set your scope and filters, click **Analyze** to preview which files will be affected, then confirm deletion. All deletions are fully undoable.

### 🗑️ Delete Properties

Remove one or more frontmatter keys from every matched file in scope. Useful for cleaning up deprecated or unwanted properties.

### ✏️ Set / Add Properties

Add new properties or overwrite existing ones with a fixed value across all files in scope.

### ⚡ JavaScript Transforms

Write a custom function body that receives each file's complete frontmatter object and returns the modified version. Full JavaScript — no restrictions.

**Example:**

```js
if (properties.status === "draft") {
  properties.status = "published";
  properties.publishedAt = new Date().toISOString().slice(0, 10);
}
return properties;
```

### 🔭 Scope Control

Choose exactly which files to operate on:

- **This folder** — files directly in the right-clicked folder
- **This folder + subfolders** — recursively includes all nested folders
- **Entire vault** — every markdown file in your vault

### 👁️ Preview Diff

Before applying, click **Preview** to see a full per-file diff of every property that will be added, modified, or deleted.

### ↩️ Undo / Redo

Every batch operation is fully undoable. Use the command palette or the history modal to reverse or re-apply operations.

### 📜 History Modal

Review a log of all past batch runs in the current session, re-view their diffs, and undo any of them individually.

---

## Quick Start

1. Right-click any folder in the Obsidian file explorer
2. Choose **"Bulk Edit Properties"**
3. Pick a tab: **Edit Properties** to modify frontmatter, or **Delete Files** to remove files in bulk
4. Set your scope and optional filters
5. For Edit Properties: fill in operations, click **Preview**, then **Apply**
6. For Delete Files: click **Analyze**, review the file list, then **Delete**

---

## Documentation

- [Installation](/installation) — How to install the plugin
- [FAQ](/faq) — Common questions and answers
- [Support](/support) — How to get help or support development
- [Changelog](/changelog) — Release history

---

## Help Shape the Future

Have an idea or a bug to report? Open an issue on [GitHub](https://github.com/Real1tyy/BatchPropertiesManipulator/issues).
