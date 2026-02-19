---
sidebar_position: 5
---

# Delete Files

The **Delete Files** tab lets you bulk-delete files that match your scope and filter criteria.

## Workflow

1. Switch to the **Delete Files** tab in the batch operations modal
2. Configure your [scope and filters](./scope-and-filters)
3. Click **Analyze** — this is required before deletion; the delete button is disabled until analysis completes
4. Review the collapsible **Files to Delete** section, which lists all matched files with pagination
5. Click **Delete N files**
6. A confirmation step appears: "Are you sure? This will move N files to trash." with **Confirm Delete** and **Cancel** buttons
7. Confirm to proceed

## What Happens During Deletion

- Files are moved to the system trash (not permanently deleted)
- A progress bar shows deletion progress with file count and percentage
- After completion, a notice reports how many files were deleted
- The operation is recorded in [History](./history)

## Undo

File deletions are fully undoable. Each deleted file's content is stored in memory before deletion. When you [undo](./undo-redo), files are recreated at their original paths with their original content.

Undo is available via:

- The **Undo last batch operation** command in the command palette
- The **Undo** button in the [History](./history) modal

## Concurrency

File deletions run concurrently with a configurable limit. See [Configuration](../configuration#concurrency) for the deletion concurrency slider.
