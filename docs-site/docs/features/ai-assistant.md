---
sidebar_position: 10
---

# AI Assistant

Describe what you want in plain English, and the AI fills the batch operation form for you.

## Supported Models

| Model             | Provider  | Notes                      |
| ----------------- | --------- | -------------------------- |
| Claude Sonnet 4.5 | Anthropic | Recommended — high quality |
| GPT-4o Mini       | OpenAI    | Fast and cheap             |
| GPT-4o            | OpenAI    | Best quality (OpenAI)      |

## Setup

1. Open Settings → **Batch Properties Manipulator** → **AI Assistant**.
2. Add at least one API key:
   - **Anthropic API key** — for Claude models. Select from Obsidian's SecretStorage, or click the manage button to create a new secret.
   - **OpenAI API key** — for GPT models. Same process.
3. Choose a **Model** from the dropdown. The plugin uses the corresponding API key automatically.

The AI section only appears in the modal when the selected model's API key is configured and contains a value.

## Usage

1. Open the batch operations modal.
2. At the top, type a description of what you want to do in the **AI Assistant** text area.
3. Click **Fill Form** (or press `Ctrl/Cmd+Enter`).
4. The AI generates values for all form fields — scope, filters, delete properties, set properties, and transform code.
5. **Review the filled fields** and adjust anything as needed.
6. Click **Preview** or **Apply** as usual.

## Examples

| Description                                                              | What it fills                                                                                              |
| ------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------- |
| "Set status to published for all draft notes in Projects/"               | Scope: `Projects/`, Frontmatter filter: `status === 'draft'`, Set: `status` → `"published"`                |
| "Delete the deprecated tag from all files"                               | Delete: `deprecated` (entire property)                                                                     |
| "Add tags 'review' and 'important' to files in Daily/ that contain TODO" | Scope: `Daily/`, Content filter: `includes('TODO')`, Set: `tags` → list `["review", "important"]` (append) |
| "Rename property 'category' to 'type' for everything in the vault"       | Transform: JS code that copies `category` to `type` and deletes `category`                                 |

## Privacy

- Only the text you type in the AI prompt is sent to the selected provider (Anthropic or OpenAI). No vault content, filenames, or property values are sent.
- Your API keys are stored securely in Obsidian's SecretStorage (not in the plugin's `data.json`) and are only used to authenticate with the respective API.
- The AI response is processed entirely on your device.
