---
sidebar_position: 3
---

# Property Analysis

Scan matched files to understand their frontmatter before making changes.

## Using Analyze

Click the **Analyze** button in the Filter section after configuring your [scope and filters](./scope-and-filters). The analysis scans all files in scope, applies your filters, and reports:

- **Matched file count** — how many files passed all filters out of the total in scope (e.g., "12 / 48 files matched")
- **Property statistics table** — every frontmatter key found across matched files, sorted by frequency
- **Matched files list** — a paginated list of all matched file paths

## Property Statistics Table

Each row shows:

| Column   | Description                                                                                                      |
| -------- | ---------------------------------------------------------------------------------------------------------------- |
| Property | The frontmatter key name                                                                                         |
| Count    | How many matched files have this property                                                                        |
| Value    | The shared value if all files have the same value, or the most common value with its percentage if values differ |

The table is sorted by frequency (most common properties first).

### Value Distribution

When a property has different values across files, the Value column shows the most common value and what percentage of files have it (e.g., "Work (45%)"). Click the value to open a **distribution modal** that shows:

- A paginated frequency table listing every distinct value, its count, and percentage — click **Load more** to reveal additional values
- A pie chart visualizing the distribution across all values, with the legend displayed below the chart for maximum chart width
- An **Expand chart** button to view the pie chart in a larger full-screen modal

The number of values shown per page defaults to 10 and can be changed in **Settings → General → Value distribution page size**.

## Matched Files List

A collapsible section listing all matched files, paginated at 50 files per page.

- **Hover** a file path to see Obsidian's link popover preview
- **Click** a file path to copy it to your clipboard

## When to Analyze

Analyze is required before using the [Delete Files](./delete-files) tab — the delete button is disabled until you run an analysis. For [Edit Properties](./edit-properties), analyzing is optional but recommended to verify your filters target the right files.
