<div align="center">

# Batch Properties Manipulator

![Release](https://img.shields.io/github/v/release/Real1tyy/BatchPropertiesManipulator?label=Latest%20Release&style=for-the-badge)
![License](https://img.shields.io/github/license/Real1tyy/BatchPropertiesManipulator?style=for-the-badge)
![Obsidian](https://img.shields.io/badge/obsidian-plugin-purple.svg?style=for-the-badge)

**Bulk edit, delete, and transform frontmatter properties across folders or your entire Obsidian vault — with full undo/redo and a diff preview.**

</div>

---

## Features

- **Right-click any folder** → "Bulk Edit Properties" to open the operation modal
- **Delete properties** — remove one or more frontmatter keys from all matched files
- **Set / Add properties** — add or overwrite key-value pairs across files
- **JavaScript transforms** — write a custom function body to apply arbitrary logic to each file's frontmatter
- **Scope control** — target a specific folder (with or without subfolders) or the entire vault
- **Preview before applying** — see a full diff of every change before committing
- **Undo / Redo** — reverse entire batch operations via the command palette
- **History modal** — review past runs, view their diffs, and undo them

---

## Installation

### BRAT (Recommended)

1. Install the [BRAT plugin](https://github.com/TfTHacker/obsidian42-brat)
2. Open Settings → BRAT → Add Beta Plugin
3. Enter: `https://github.com/Real1tyy/BatchPropertiesManipulator`
4. Enable the plugin in Community Plugins

### Manual

1. Download `main.js`, `manifest.json`, and `styles.css` from the [latest release](https://github.com/Real1tyy/BatchPropertiesManipulator/releases)
2. Place them in `{vault}/.obsidian/plugins/batch-properties-manipulator/`
3. Enable the plugin in Settings → Community Plugins

---

## Usage

1. Right-click any folder in the file explorer
2. Choose **"Bulk Edit Properties"**
3. Fill in any combination of:
   - **Delete**: property names to remove
   - **Set / Add**: key-value pairs to add or overwrite
   - **Transform**: JavaScript function body (receives `properties`, must return the modified object)
4. Choose your scope (this folder / entire vault) and subfolder option
5. Click **Preview** to see the diff, or **Apply** to run

### Transform Example

```js
if (properties.status === "draft") {
  properties.status = "published";
  properties.publishedAt = new Date().toISOString().slice(0, 10);
}
return properties;
```

---

## Commands

| Command                                                   | Description                      |
| --------------------------------------------------------- | -------------------------------- |
| `Batch Properties Manipulator: Undo last batch operation` | Reverses the most recent batch   |
| `Batch Properties Manipulator: Redo last batch operation` | Re-applies the last undone batch |
| `Batch Properties Manipulator: Open operation history`    | Opens the history modal          |

---

## Documentation

📚 **[Full Documentation](https://real1tyy.github.io/BatchPropertiesManipulator/)**

---

## License

[AGPL-3.0](./LICENSE) © 2025-2026 Real1tyy
