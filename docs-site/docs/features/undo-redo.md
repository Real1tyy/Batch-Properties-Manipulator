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

## Form Undo / Redo

In addition to undoing applied batch operations, you can also undo and redo changes to the form itself — before you hit Apply.

### What Gets Captured

A snapshot of the entire form is saved before each structural change:

- **AI fill** — before the AI overwrites the form
- **Clear** — before all fields are reset
- **Add/remove rows** — adding or removing delete-property or set-property rows
- **Type changes** — changing the delete mode (property vs. values) or the value type dropdown on set rows
- **Restore from minimize** — before the saved state replaces the current form
- **Text input** — typing in any text field, textarea, select, or checkbox triggers a debounced snapshot after you stop typing (~500ms). This groups rapid keystrokes into a single undoable step.

### How to Use

| Action | Keyboard                                                | Button           |
| ------ | ------------------------------------------------------- | ---------------- |
| Undo   | `Ctrl+Z` (Windows/Linux) or `Cmd+Z` (macOS)             | ↩ in the header |
| Redo   | `Ctrl+Shift+Z` (Windows/Linux) or `Cmd+Shift+Z` (macOS) | ↪ in the header |

Keyboard shortcuts work regardless of which element has focus — you can press `Ctrl+Z` while typing in a text field and it will undo the form change.

The undo and redo buttons update their enabled state immediately after each action.

### Collapse State

Collapsible sections (Scope, Filter, Add New Properties, etc.) remember their open/closed state across undo/redo operations. Undoing a change will not reset which sections you had expanded or collapsed.

### History Scope

- Form undo/redo history **survives minimize and restore** — you can minimize the modal, restore it later, and still undo previous form changes.
- History **resets when a new modal opens** — opening a fresh batch operations modal starts with an empty history.
- A maximum of 50 snapshots are kept. Older snapshots are discarded when the limit is reached.

## Limitations

- **Batch undo is all-or-nothing** — you cannot undo part of a batch. Each batch is a single undoable unit.
- **Deleted files that no longer exist** — if a file was modified by a batch but has since been deleted outside the plugin, that file is skipped during undo. A warning is logged to the console.
- **Redo stack clears on new operation** — performing a new batch operation after undoing clears the redo stack, as with standard undo/redo behavior.
