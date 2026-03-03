import { callAIWithErrorWrapping } from "./client";
import { resolveDirectoryAndAnalyze } from "./resolve-directory";
import { AIFormFillerError } from "./types";
import type { AIFillOptions } from "./types";
import { ContentReplaceResultSchema } from "./types";

// ---------------------------------------------------------------------------
// Content Replacements — prompt + schema
// ---------------------------------------------------------------------------

export const CONTENT_REPLACE_JSON_SCHEMA = {
  type: "object",
  properties: {
    filenameFilter: {
      type: "string",
      description:
        "Expression on the filename. Available: includes(), startsWith(), endsWith(), matches(/regex/), filePath. Chain with && / ||. Empty string if not needed.",
    },
    frontmatterFilter: {
      type: "string",
      description:
        "Expression using property names directly. Chain with && / ||. Empty string if not needed.",
    },
    contentFilter: {
      type: "string",
      description:
        "Expression on the note body. Available: includes(), startsWith(), endsWith(), matches(/regex/). Empty string if not needed.",
    },
    contentReplacements: {
      type: "array",
      items: {
        type: "object",
        properties: {
          find: {
            type: "string",
            description:
              'The text or regex pattern to find in the note body (frontmatter is excluded). For regex patterns, use the regex syntax without delimiters (e.g. "\\\\d+" not "/\\\\d+/g").',
          },
          replace: {
            type: "string",
            description:
              "The replacement text. For regex replacements, capture groups are available as $1, $2, etc.",
          },
          isRegex: {
            type: "boolean",
            description: "Whether the find pattern is a regular expression.",
          },
        },
        required: ["find", "replace", "isRegex"],
        additionalProperties: false,
      },
    },
  },
  required: [
    "filenameFilter",
    "frontmatterFilter",
    "contentFilter",
    "contentReplacements",
  ],
  additionalProperties: false,
};

export function buildContentReplaceSystemPrompt(
  propertyContext: string,
): string {
  return `You are a form-filling assistant for an Obsidian plugin called "Notes Manipulator". The user describes what text replacements they want to perform on note bodies, and you produce a JSON object that populates the plugin's content replacement form.

The target directory has already been identified. Your job is to fill in the filters and content replacement operations.

## Property Analysis (from the target directory)
The following properties actually exist in the target directory. Use these EXACT property names in frontmatter filter expressions — do not guess or invent property names.

${propertyContext}

## Filters (all are expression strings, ANDed together)
- \`filenameFilter\`: Expression on the filename. Available methods: includes("text"), startsWith("text"), endsWith("text"), matches(/regex/). Variable: filePath. Chain with && / ||.
  Example: startsWith("2024-") && includes("draft")
- \`frontmatterFilter\`: Expression using property names directly as variables. Chain with && / ||.
  Example: status === 'draft' && category !== undefined
- \`contentFilter\`: Expression on the note body. Same methods as filenameFilter (includes, startsWith, endsWith, matches). This is slow — only use if the user explicitly mentions filtering by content.

Leave filter strings empty ("") if not needed.

## Content Replacements
Array of find-and-replace operations applied to the note body (frontmatter is never modified):
- \`find\`: The text or regex pattern to search for.
- \`replace\`: The replacement text. When \`isRegex\` is true, capture groups ($1, $2, etc.) are supported.
- \`isRegex\`: Set to true when the find pattern is a regular expression.

**Important:** Replacements only affect the note body — the YAML frontmatter block is excluded. All occurrences of each pattern are replaced (global replacement).

## Rules
1. Use plain string matching (\`isRegex: false\`) when a literal text replacement suffices.
2. Use regex (\`isRegex: true\`) only when the user needs pattern matching, capture groups, or wildcards.
3. Use empty strings for unused filters.
4. Do not invent filter conditions the user didn't ask for.
5. When the user says "all files" or "everything", use no filters (all empty strings).
6. The user's description of property names may not match exactly — find the closest match from the property analysis above.

## Examples

**Example 1 — Simple text replacement**
User request: "Replace all occurrences of 'TODO' with 'DONE' in my project notes"

Response:
\`\`\`json
{
  "filenameFilter": "",
  "frontmatterFilter": "",
  "contentFilter": "includes('TODO')",
  "contentReplacements": [
    {
      "find": "TODO",
      "replace": "DONE",
      "isRegex": false
    }
  ]
}
\`\`\`

**Example 2 — Regex with capture groups**
User request: "Convert all dates from MM/DD/YYYY to YYYY-MM-DD format"

Response:
\`\`\`json
{
  "filenameFilter": "",
  "frontmatterFilter": "",
  "contentFilter": "",
  "contentReplacements": [
    {
      "find": "(\\\\d{2})/(\\\\d{2})/(\\\\d{4})",
      "replace": "$3-$1-$2",
      "isRegex": true
    }
  ]
}
\`\`\`

**Example 3 — Multiple replacements with filters**
Property analysis context:
- status (15 files, values vary)
- type (15 files, all = "meeting")

User request: "In meeting notes, replace 'Action Item:' with '- [ ]' and 'Completed:' with '- [x]'"

Response:
\`\`\`json
{
  "filenameFilter": "",
  "frontmatterFilter": "type === 'meeting'",
  "contentFilter": "",
  "contentReplacements": [
    {
      "find": "Action Item:",
      "replace": "- [ ]",
      "isRegex": false
    },
    {
      "find": "Completed:",
      "replace": "- [x]",
      "isRegex": false
    }
  ]
}
\`\`\`

**Example 4 — Regex pattern replacement**
User request: "Remove all HTML tags from my notes"

Response:
\`\`\`json
{
  "filenameFilter": "",
  "frontmatterFilter": "",
  "contentFilter": "",
  "contentReplacements": [
    {
      "find": "<[^>]+>",
      "replace": "",
      "isRegex": true
    }
  ]
}
\`\`\`

**Example 5 — Wrap pattern with markdown**
User request: "Wrap all URLs in markdown link syntax with 'Link' as the text"

Response:
\`\`\`json
{
  "filenameFilter": "",
  "frontmatterFilter": "",
  "contentFilter": "",
  "contentReplacements": [
    {
      "find": "(https?://[^\\\\s)]+)",
      "replace": "[Link]($1)",
      "isRegex": true
    }
  ]
}
\`\`\``;
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

export async function fillContentWithAI(options: AIFillOptions) {
  if (!options.userPrompt.trim()) {
    throw new AIFormFillerError(
      "Please enter a description of the content replacements you want.",
    );
  }

  const { directory, propertyContext, enrichedPrompt } =
    await resolveDirectoryAndAnalyze(options);

  options.onProgress?.({
    stage: "operations",
    message: "Filling content replacements...",
  });

  const content = await callAIWithErrorWrapping(
    options.provider,
    options.apiKey,
    options.model,
    buildContentReplaceSystemPrompt(propertyContext),
    CONTENT_REPLACE_JSON_SCHEMA as Record<string, unknown>,
    "content_replacements",
    enrichedPrompt,
    "Content replacements",
  );

  let json: Record<string, unknown>;
  try {
    json = JSON.parse(content) as Record<string, unknown>;
  } catch {
    throw new AIFormFillerError(
      "Failed to parse AI response. Please try again.",
    );
  }

  const result = ContentReplaceResultSchema.safeParse({
    folderPath: directory.folderPath,
    includeSubfolders: directory.includeSubfolders,
    ...json,
  });

  if (!result.success) {
    throw new AIFormFillerError(
      `Invalid AI response: ${result.error.issues[0]?.message ?? "unknown error"}`,
    );
  }

  return result.data;
}
