---
sidebar_position: 100
---

# Changelog

All notable changes to Notes Manipulator will be documented here.

---

## 0.3.0 - 2026-03-03

- **Edit Content mode**: A new "Edit Content" tab in the batch operations modal lets you find and replace text across note bodies in bulk. Supports both plain text and regex replacements with capture groups. Fully undoable, with AI assistant and JSON fill support. Presets are stored separately per mode. [Learn more →](./features/edit-content)

- **Value distribution**: Properties with varying values now show the most common value and its percentage instead of a plain "(varies)" label. Click the value to open a distribution modal with a paginated frequency table, a pie chart with bottom legend, and an expand button for a full-screen chart view. Configure the table page size in Settings → General. [Learn more →](./features/property-analysis)

- **Presets**: Save and load form configurations as named presets. Click **Save** in the header to persist the current scope, filters, and operations, then **Load** to restore them later. Presets are scoped per mode (Edit Properties, Delete Files, Order Properties) and can be overridden, renamed, or deleted. The Load modal now shows each preset as a styled row with the name, creation date, and action buttons (load, rename, delete). Rename presets inline by clicking the pencil icon. [Learn more →](./features/presets)

- **JSON form filler**: Fill the batch operation form by pasting a JSON object — no API key required. Click the **JSON** button in the modal header, edit the pre-filled template, and click Fill Form. Adapts to the current tab: full schema in Edit Properties, filters-only in Delete Files / Order Properties. [Learn more →](./features/json-form-filler)

- **Property order preservation fix**: Loading a preset or filling the Order Properties form via JSON no longer scrambles the property order. Previously, the post-load analysis would overwrite the saved order with the order discovered from files. Now the saved order is preserved and only newly discovered properties are appended.

- **Property transform expressions**: Compute a property's value from other frontmatter properties using a simple expression — no JavaScript function body needed. Available via the "Transform..." context menu item on any property in the analysis table, or as a "Transform" value type when adding new properties. The AI assistant can also generate transform expressions automatically. [Learn more →](./features/edit-properties#transform-expressions)

- **Action column overflow fix**: Long values in the Action column of the properties table are now truncated with an ellipsis instead of pushing the column off-screen.

- **Interactive property actions**: Right-click any property in the analysis table to delete it, set a value, or clear an action — no more retyping property names. A new "Action" column shows the pending action for each property with visual feedback (strikethrough for deletes, value preview for sets). The separate "Delete Properties" section has been removed; all property modifications now happen inline. The "Set / Add Properties" section has been renamed to "Add New Properties" for properties not yet in the analysis. [Learn more →](./features/edit-properties)

- **Prominent Analyze button**: The Analyze button is now always visible between the Filter section and the analysis panel, instead of being buried inside the collapsible Filter section. When opening from a folder context menu, analysis runs automatically so properties are ready immediately. [Learn more →](./features/edit-properties)

- **Streamlined modal layout**: When opening from a folder context menu, the Scope and Filter sections start collapsed since the scope is already set. The Filter section now always starts collapsed to reduce visual noise. [Learn more →](./features/edit-properties)

- **Property ordering**: A new "Order Properties" tab lets you reorder frontmatter keys across files in bulk. Switching to this tab automatically analyzes the vault (or current scope), so properties are ready to reorder immediately. Rearrange with drag-and-drop or arrow buttons (including move-to-top/bottom), preview the impact, and apply — values stay unchanged, only key order is updated. Fully undoable. [Learn more →](./features/property-ordering)

- **AI Assistant in all tabs**: The AI Assistant now appears in the Delete Files and Order Properties tabs as well. In these modes it fills only the scope and filters (not operations), so you can describe which files to target in plain English. [Learn more →](./features/ai-assistant)

- **Disable AI Assistant**: A new toggle in Settings → AI → Enable AI Assistant lets you completely hide the AI section from the batch operations modal. [Learn more →](./configuration)

- **Configurable file list page size**: Control how many files are shown per page in file lists via Settings → General → Display. Adjustable from 10 to 500 (default: 50). [Learn more →](./configuration)

- **History undo/redo tracking**: The operation history modal now tracks undo state per entry — undone operations show a "Redo" button instead of "Undo", with a visual dimmed style. Only the most recent actionable entry is enabled (stack semantics). Adding a new operation discards any undone entries. Undo/redo from the command palette also stays in sync. [Learn more →](./features/history)

- **Custom AI Prompts**: Define reusable context snippets in Settings → AI → Custom Prompts, then toggle them on as pill-shaped chips in the AI Assistant section of the batch modal. Selected prompts are automatically prepended to your request so the AI understands your vault's terminology without re-explaining it each time. [Learn more →](./features/ai-assistant#custom-prompts)

- **Improved chart colors**: The pie chart now uses a curated palette of 20 visually distinct colors instead of basic sequential hues, providing much better variety and readability. [Learn more →](./configuration#properties)

- **Collapsible properties table**: The properties table in the Statistics tab can now be collapsed and expanded, matching the existing chart toggle behavior. [Learn more →](./configuration#properties)

- **Expandable chart**: Click the "Expand" button next to the pie chart to open it in a full-size modal for a better view of property distribution. [Learn more →](./configuration#properties)

- **Tabbed settings**: Settings are now organized into **General** and **Statistics** tabs with a navigation bar, a search bar for filtering settings, and footer links to documentation, changelog, support, and playlist. The properties overview and pie chart have moved to the Statistics tab and load automatically when you navigate there — no more clicking "Load". [Learn more →](./configuration)

- **Form undo/redo improvements**: `Ctrl+Z` / `Cmd+Z` now works even when an input field is focused. Typing in any text field, textarea, or changing selects/checkboxes now creates debounced snapshots so your edits are undoable. Collapsible sections remember their open/closed state across undo/redo operations. The undo/redo header buttons now update their enabled state immediately after each action. [Learn more →](./features/undo-redo#form-undo--redo)

- **Properties overview**: View all vault-wide frontmatter properties, file counts, and a distribution pie chart directly in settings. [Learn more →](./configuration#properties)

- **Slash scope fix**: Entering "/" in the directory field now correctly treats the scope as the entire vault. [Learn more →](./features/scope-and-filters#scope)

- **AI Assistant**: Describe what you want in plain English and the AI fills the batch operation form automatically — scope, filters, delete/set operations, and transforms. Supports Claude Opus 4.6, Sonnet 4.6, Haiku 4.5, GPT-5.2, GPT-5.1, GPT-5 Mini, and GPT-5 Nano. API keys are stored securely via Obsidian's SecretStorage. [Learn more →](./features/ai-assistant)

- **Multi-step AI form filling**: The AI assistant now uses a two-step process — it first identifies the target directory from your vault's actual folder structure, then analyzes the real properties in that directory before filling filters and operations. This produces much more accurate results since the AI sees real property names instead of guessing. [Learn more →](./features/ai-assistant#how-it-works)

- **Content filter**: Filter files by their text content using JavaScript expressions — `includes()`, `startsWith()`, `endsWith()`, `matches(/regex/)`, and the raw `content` variable are available directly. [Learn more →](./features/scope-and-filters#content-filter)

- **Minimized modal**: Closing the modal (Escape or X) now minimizes it instead of discarding your inputs. All state is preserved and can be restored from the command palette via "Restore minimized batch operations modal". [Learn more →](./features/minimized-modal)

## 0.2.0 - 2026-02-19

- **Remove values from list**: A new delete mode that removes specific values from list properties without deleting the key. If the list becomes empty, the key is deleted. [Learn more →](./features/edit-properties#delete-properties)

- **Typed value inputs for Set/Add**: Set/Add properties now supports explicit value types — String, Number, Boolean, List (with Replace/Append modes), Date, Datetime, and Object (JSON). [Learn more →](./features/edit-properties#set--add-properties)

## 0.1.0 - 2026-02-19

- **Delete Files mode**: A new tab in the batch operations modal lets you delete matched files in bulk. Use scope and filter settings to select files, preview the list, and confirm deletion. Fully undoable — deleted files can be restored via the Undo command or the History modal. [Learn more →](./features/delete-files)

- **Simplified filter expressions**: Filters now use expression syntax — no `return` keyword needed. Frontmatter filter: property names are available directly as variables (e.g. `status === 'draft'`). Filename filter: use `includes()`, `startsWith()`, `endsWith()`, and `matches(/regex/)` directly. [Learn more →](./features/scope-and-filters#filters)

- **Folder context menu**: Right-click any folder in the file explorer to open the "Bulk Edit Properties" modal pre-scoped to that folder. [Learn more →](./commands#folder-context-menu)

- **Delete operation**: Remove one or more frontmatter properties by name from all files in scope. [Learn more →](./features/edit-properties#delete-properties)

- **Set / Add operation**: Add or overwrite frontmatter key-value pairs across all files in scope. [Learn more →](./features/edit-properties#set--add-properties)

- **JavaScript transform**: Write a custom function body that receives the full frontmatter object and returns the modified version. Supports arbitrary JS logic. [Learn more →](./features/edit-properties#javascript-transform)

- **Scope selector**: Choose between the right-clicked folder (with or without subfolders) or the entire vault. [Learn more →](./features/scope-and-filters#scope)

- **Preview diff**: Run operations in dry-run mode and view a per-file before/after diff before committing. [Learn more →](./features/preview-and-diff)

- **Undo / Redo**: Every batch is wrapped in a macro command and pushed to a session-scoped undo stack. Reverse or re-apply via command palette. [Learn more →](./features/undo-redo)

- **History modal**: View all past batch runs for the session, inspect their diffs, and undo them. [Learn more →](./features/history)

- **Property analysis**: Analyze matched files to see property frequency, shared values, and a paginated file list with hover previews. [Learn more →](./features/property-analysis)

- **Settings tab**: Configure history limit, property concurrency, and deletion concurrency. Clear session history from settings. [Learn more →](./configuration)
