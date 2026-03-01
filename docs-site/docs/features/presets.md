---
sidebar_position: 12
---

# Presets

Presets let you save and reuse batch operation configurations across sessions. Instead of re-entering the same scope, filters, and property actions every time, save them once and load them with a click.

## Saving a Preset

1. Configure the batch operation form as desired (scope, filters, operations).
2. Click the **Save** button in the modal header.
3. Choose **Create new preset** or select an existing preset to override.
4. Enter a name and click **Save**.

The preset captures the current form state: folder path, subfolder toggle, all three filter fields, and any mode-specific data (property actions and set pairs for Edit Properties, property order for Order Properties).

## Loading a Preset

1. Click the **Load** button in the modal header.
2. A list of presets saved for the current mode appears, each showing its name, creation date, and action buttons.
3. Click the **download** icon on any preset to fill the form with its saved configuration.

After loading, the plugin automatically re-runs analysis so the properties table is up to date.

## Renaming a Preset

In the Load modal, click the **pencil** icon next to any preset. The name becomes an editable text field — type the new name and press **Enter** or click away to confirm. Press **Escape** to cancel.

## Deleting a Preset

In the Load modal, click the **trash** icon next to any preset to delete it. This action is immediate and cannot be undone.

## Mode Scoping

Presets are scoped to the active tab:

- **Edit Properties** presets store scope, filters, property actions, and set pairs.
- **Delete Files** presets store scope and filters.
- **Order Properties** presets store scope, filters, and the property order.

When you switch tabs, the Save and Load buttons operate on that tab's presets only.
