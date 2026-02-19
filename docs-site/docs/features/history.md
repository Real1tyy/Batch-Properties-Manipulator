---
sidebar_position: 8
---

# History

Review and manage all batch operations performed during the current session.

## Opening History

- Command palette → **Open operation history**
- Settings tab → **Open History** button

## History Entries

Each entry shows:

| Field     | Description                                                                            |
| --------- | -------------------------------------------------------------------------------------- |
| Timestamp | When the operation was performed                                                       |
| Scope     | "Entire vault" or "Folder: path"                                                       |
| Stats     | Files scanned and files changed (for property edits), or files deleted (for deletions) |

Entries are listed in reverse-chronological order (most recent first).

## Actions Per Entry

| Button    | Availability            | Description                                                                  |
| --------- | ----------------------- | ---------------------------------------------------------------------------- |
| View Diff | Property edit runs only | Opens the [Diff Modal](./preview-and-diff) showing the changes from that run |
| Undo      | All runs                | Reverses the operation via [Undo & Redo](./undo-redo) and refreshes the list |

## Session Scope

History is stored in memory and does not persist across Obsidian restarts. The maximum number of entries is controlled by the history limit in [settings](../configuration#history) (default: 20).

## Clearing History

Settings tab → **Clear** button. This removes all history entries and clears both the undo and redo stacks.
