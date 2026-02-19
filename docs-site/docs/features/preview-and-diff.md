---
sidebar_position: 6
---

# Preview & Diff

Review changes before and after applying batch operations.

## Preview

Click **Preview** in the Edit Properties tab to run all operations in dry-run mode. No files are modified. The plugin computes diffs for every matched file and opens the Diff Modal.

## Diff Modal

The Diff Modal shows a paginated list of affected files (50 per page). Each file is a collapsible row displaying property-level changes with color coding:

| Color  | Meaning                |
| ------ | ---------------------- |
| Green  | Property added         |
| Red    | Property deleted       |
| Yellow | Property value changed |

Hover over a file path to see Obsidian's link popover preview.

## After Applying

The Diff Modal also opens automatically after clicking **Apply**, showing the final changes that were written. This confirms exactly what was modified.

## No Changes

If Preview shows no files, all operations were no-ops for every file in scope — for example, deleting a key that doesn't exist or setting a value that already matches.
