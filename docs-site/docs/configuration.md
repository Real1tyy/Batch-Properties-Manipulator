---
sidebar_position: 8
---

# Configuration

Access: Settings (`Ctrl/Cmd+,`) → **Batch Properties Manipulator**

Settings are split into two tabs, selectable via the navigation bar at the top. A **search bar** on the right side of the navigation bar lets you filter settings by name or description across all tabs — type at least two characters to start searching.

Footer links at the bottom of the settings page provide quick access to the documentation site, changelog, support page, and video playlist.

## General

### AI Assistant

**Enable AI Assistant** (default: on): Show or hide the AI Assistant section in the batch operations modal. Turn off to completely remove the AI section.

**Anthropic API Key**: Select an Anthropic API key from Obsidian's SecretStorage for Claude models. Required for the [AI Assistant](./features/ai-assistant) feature when using a Claude model.

**OpenAI API Key**: Select an OpenAI API key from Obsidian's SecretStorage for GPT models. Required when using a GPT model.

**Model** (default: `Claude Sonnet 4.5`): Which AI model to use for form filling. The plugin automatically uses the corresponding API key based on the model's provider. Available models: Claude Sonnet 4.5, GPT-4o Mini, GPT-4o.

### History

**History Limit** (default: `20`, range: 1–100): Maximum number of batch operations kept in the session undo history. Older entries are discarded when the limit is reached.

### Concurrency

**Property Concurrency** (default: `5`, range: 1–20): Number of files written in parallel during property edit operations. Higher values are faster but use more resources.

**Deletion Concurrency** (default: `5`, range: 1–20): Number of files deleted in parallel during bulk deletion. Higher values are faster but use more resources.

### Actions

**Open History**: Opens the [History](./features/history) modal directly from settings.

**Clear**: Clears all history entries and both the undo and redo stacks. This action cannot be undone.

## Statistics

**Vault property overview**: Navigating to the Statistics tab automatically scans all markdown files in your vault and displays a summary of every frontmatter property. The results include:

- A summary line showing the total number of properties and files
- A collapsible table listing each property name, how many files contain it, and whether all files share the same value (toggle visibility with the Show/Hide button)
- A collapsible pie chart showing the distribution of properties by file count, using a curated palette of visually distinct colors (toggle visibility with the Show/Hide button). Click "Expand" to open the chart in a full-size modal

This gives you an at-a-glance view of all properties without opening the batch operations modal.

## Resetting Settings

1. Close Obsidian
2. Navigate to `<vault>/.obsidian/plugins/batch-properties-manipulator/`
3. Delete or rename `data.json`
4. Restart Obsidian
