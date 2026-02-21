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
| Status    | Active entries appear normally; undone entries appear dimmed with an "Undone" label    |

Entries are listed in reverse-chronological order (most recent first).

## Actions Per Entry

| Button    | When shown               | Description                                                                  |
| --------- | ------------------------ | ---------------------------------------------------------------------------- |
| View Diff | Property edit runs only  | Opens the [Diff Modal](./preview-and-diff) showing the changes from that run |
| Undo      | Most recent active entry | Reverses the operation and marks it as undone                                |
| Redo      | Most recent undone entry | Re-applies the undone operation                                              |

Undo and redo follow standard stack semantics — you can only undo the most recent active operation and redo the most recent undone operation. Performing a new batch operation discards all undone entries (the redo branch is lost), just like undo/redo in a text editor.

## Command Palette Sync

Undo and redo actions triggered from the command palette (**Undo last batch operation** / **Redo last batch operation**) also update the history modal's tracking, so the state stays consistent regardless of where you trigger the action.

## Session Scope

History is stored in memory and does not persist across Obsidian restarts. The maximum number of entries is controlled by the history limit in [settings](../configuration#history) (default: 20).

## Clearing History

Settings tab → **Clear** button. This removes all history entries and clears both the undo and redo stacks.
