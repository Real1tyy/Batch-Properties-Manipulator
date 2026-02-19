---
sidebar_position: 7
---

# Undo & Redo

Every batch operation — both property edits and file deletions — is fully undoable.

## How It Works

Each batch operation is wrapped in a macro command that records every individual file change. When you undo, all changes from that batch are reversed in reverse order.

- **Property edits**: each file's frontmatter is restored to its previous state
- **File deletions**: each file is recreated at its original path with its stored content

## Using Undo / Redo

| Action            | How                                                           |
| ----------------- | ------------------------------------------------------------- |
| Undo              | Command palette → **Undo last batch operation**               |
| Redo              | Command palette → **Redo last batch operation**               |
| Undo from history | Open [History](./history) modal → click **Undo** on any entry |

A notice confirms each undo/redo action. If there is nothing to undo or redo, a notice informs you.

## Session Scope

Undo/redo history is stored in memory only. It does not persist across Obsidian restarts. The maximum number of undoable operations is configurable in [settings](../configuration#history) (default: 20).

## Limitations

- **Undo is all-or-nothing** — you cannot undo part of a batch. Each batch is a single undoable unit.
- **Deleted files that no longer exist** — if a file was modified by a batch but has since been deleted outside the plugin, that file is skipped during undo. A warning is logged to the console.
- **Redo stack clears on new operation** — performing a new batch operation after undoing clears the redo stack, as with standard undo/redo behavior.
