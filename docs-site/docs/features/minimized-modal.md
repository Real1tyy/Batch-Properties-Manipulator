---
sidebar_position: 9
---

# Minimized Modal

Close the batch operations modal without losing your work.

## How It Works

When you close the modal (by clicking the X button or pressing Escape), the modal **minimizes** instead of discarding your inputs. A notice appears: "Modal minimized — restore via command palette."

All modal state is preserved:

- Current tab (Edit Properties / Delete Files)
- Directory path and include subfolders setting
- All filter expressions
- Delete property entries
- Set/Add property entries
- JavaScript transform code

## Restoring

Open the command palette and run **Restore minimized batch operations modal**. This command only appears when a minimized modal exists. The modal reopens with all previous inputs intact.

## Force Close

After a successful **Apply** or **Delete** operation, the modal closes fully without minimizing. The saved state is cleared.
