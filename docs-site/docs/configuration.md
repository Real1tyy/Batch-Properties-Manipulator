---
sidebar_position: 8
---

# Configuration

Access: Settings (`Ctrl/Cmd+,`) → **Batch Properties Manipulator**

## History

**History Limit** (default: `20`, range: 1–100): Maximum number of batch operations kept in the session undo history. Older entries are discarded when the limit is reached.

## Concurrency

**Property Concurrency** (default: `5`, range: 1–20): Number of files written in parallel during property edit operations. Higher values are faster but use more resources.

**Deletion Concurrency** (default: `5`, range: 1–20): Number of files deleted in parallel during bulk deletion. Higher values are faster but use more resources.

## Actions

**Open History**: Opens the [History](./features/history) modal directly from settings.

**Clear**: Clears all history entries and both the undo and redo stacks. This action cannot be undone.

## Resetting Settings

1. Close Obsidian
2. Navigate to `<vault>/.obsidian/plugins/batch-properties-manipulator/`
3. Delete or rename `data.json`
4. Restart Obsidian
