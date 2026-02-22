---
sidebar_position: 10
---

# AI Assistant

Describe what you want in plain English, and the AI fills the batch operation form for you.

## Supported Models

| Model             | Provider  | Notes                                    |
| ----------------- | --------- | ---------------------------------------- |
| Claude Opus 4.6   | Anthropic | Best quality — deep reasoning            |
| Claude Sonnet 4.6 | Anthropic | Recommended — balanced quality and speed |
| Claude Haiku 4.5  | Anthropic | Fast and cheap                           |
| GPT-5.2           | OpenAI    | Best quality (OpenAI)                    |
| GPT-5.1           | OpenAI    | Strong general-purpose                   |
| GPT-5 Mini        | OpenAI    | Fast and cheap                           |
| GPT-5 Nano        | OpenAI    | Ultra cheap — lightweight tasks          |

## Setup

1. Open Settings → **Batch Properties Manipulator** → **AI Assistant**.
2. Add at least one API key:
   - **Anthropic API key** — for Claude models. Select from Obsidian's SecretStorage, or click the manage button to create a new secret.
   - **OpenAI API key** — for GPT models. Same process.
3. Choose a **Model** from the dropdown. The plugin uses the corresponding API key automatically.

The AI section only appears in the modal when the selected model's API key is configured and contains a value.

## Usage

The AI Assistant appears in all three tabs — **Edit Properties**, **Delete Files**, and **Order Properties** — and adapts its behavior to the current mode.

### Edit Properties tab

1. Type a description of what you want to do in the **AI Assistant** text area.
2. Click **Fill Form** (or press `Ctrl/Cmd+Enter`).
3. The AI fills scope, filters, **and** operations (delete/set/transform).
4. Review and adjust, then Preview or Apply.

### Delete Files / Order Properties tabs

1. Type a description of which files to target.
2. Click **Fill Filters** (or press `Ctrl/Cmd+Enter`).
3. The AI fills only the scope and filters — no operations are generated.
4. Review the matched files, then proceed with the tab's workflow.

## Disabling the AI Assistant

If you don't use the AI features, you can hide the entire section:

1. Open Settings → **Batch Properties Manipulator** → **AI**.
2. Turn off **Enable AI Assistant**.

The AI section will no longer appear in the batch operations modal.

## How It Works

The AI assistant uses a two-step process to produce accurate results:

1. **Directory identification** — The AI receives a tree of all directories in your vault and picks the one that matches your description. The status shows "Identifying target directory...".
2. **Property analysis** — The plugin scans all files in the identified directory and analyzes their frontmatter properties (names, types, values). The status shows "Analyzing properties...".
3. **Operations filling** — The AI receives the real property analysis and uses it to fill filters, delete/set operations, and transforms with exact property names. The status shows "Filling operations...".

After all steps complete, the plugin automatically runs an analysis so you can immediately see how many files match.

This two-step approach means the AI works with your vault's actual structure and property names, rather than guessing — producing much more accurate form fills.

## Examples

| Description                                                              | What it fills                                                                                              |
| ------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------- |
| "Set status to published for all draft notes in Projects/"               | Scope: `Projects/`, Frontmatter filter: `status === 'draft'`, Set: `status` → `"published"`                |
| "Delete the deprecated tag from all files"                               | Delete: `deprecated` (entire property)                                                                     |
| "Add tags 'review' and 'important' to files in Daily/ that contain TODO" | Scope: `Daily/`, Content filter: `includes('TODO')`, Set: `tags` → list `["review", "important"]` (append) |
| "Set total to the sum of readCount and listenCount"                      | Set: `total` with transform expression `readCount + listenCount`                                           |

## Custom Prompts

Custom prompts let you define reusable context snippets that get prepended to your AI requests. This is useful when your vault uses domain-specific terminology that the AI wouldn't know about otherwise.

### Defining Custom Prompts

1. Open Settings → **Batch Properties Manipulator** → **AI**.
2. Scroll to the **Custom Prompts** section.
3. Click **+ Add Prompt**.
4. Enter a **Title** (short label shown as a chip) and **Content** (the context the AI should know).
5. Click **Save**.

You can edit or delete existing prompts at any time from the same settings page.

### Using Custom Prompts

1. Open the batch operations modal.
2. In the **AI Assistant** section, you'll see pill-shaped chips for each custom prompt.
3. Click a chip to toggle it on (highlighted) or off.
4. Type your request in the text area and click **Fill Form**.
5. The selected prompts' content is automatically prepended to your request, giving the AI the context it needs.

You can select multiple prompts at once — all selected contexts are combined.

### Examples

| Title          | Content                                                                                            | Use case                                                                         |
| -------------- | -------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| All-day events | Events with a `date` property and `allDay` property set to `true`.                                 | "Set status to done for all-day events" — AI knows which properties to filter on |
| Project files  | Files in the `Projects/` folder with a `type` property set to `"project"` and a `status` property. | "Archive completed projects" — AI understands your project structure             |
| Weekly reviews | Notes whose filename starts with "Weekly Review" and have a `weekNumber` property.                 | "Add a summary property to all weekly reviews"                                   |

## Privacy

- Your vault's **directory structure** (folder names only, not file names or contents) is sent to the AI in the first step.
- A **summary of property names and statistics** (property names, how many files have each property, and whether all values are the same) is sent in the second step. Individual file contents are never sent.
- Your **AI prompt text** is sent in both steps.
- Your API keys are stored securely in Obsidian's SecretStorage (not in the plugin's `data.json`) and are only used to authenticate with the respective API.
- The AI response is processed entirely on your device.
