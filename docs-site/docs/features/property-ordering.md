---
sidebar_position: 6
---

# Property Ordering

The **Order Properties** tab lets you control the order of frontmatter keys across files in bulk. Reorder YAML properties into a consistent sequence, then apply the new order to all matched files at once.

## Workflow

1. Switch to the **Order Properties** tab in the batch operations modal
2. Configure your [scope and filters](./scope-and-filters)
3. Click **Analyze** — this scans all matched files and builds an aggregated property list in the order they first appear (first file's keys come first, then any new keys from subsequent files)
4. Reorder properties by **dragging and dropping** them, or use the arrow buttons: **⇈** (move to top), **↑** (move up), **↓** (move down), **⇊** (move to bottom)
5. Click **Preview** to see how many files would be affected
6. Click **Apply** to rewrite the frontmatter key order in all matched files

## How Ordering Works

- The initial property list is built by scanning matched files in order. Each property is added the first time it appears (DFS-style aggregation).
- When you apply a new order, each file's frontmatter keys are rewritten to match the desired sequence. Properties that exist in the file but not in the order list are appended at the end, preserving their original relative order.
- Only files whose key order actually differs from the desired order are modified — files already in the correct order are left untouched.
- Property **values** are never changed — only the order of keys in the YAML frontmatter is affected.

## Undo

Property reordering is fully undoable. When you undo, each file's frontmatter is restored to its original key order.

Undo is available via:

- The **Undo last batch operation** command in the command palette
- The **Undo** button in the [History](./history) modal

## Concurrency

Reordering runs concurrently with the same property concurrency setting used for Edit Properties. See [Configuration](../configuration#concurrency) for the concurrency slider.
