import { callAIWithErrorWrapping } from "./client";
import { resolveDirectoryAndAnalyze } from "./resolve-directory";
import { AIFormFillerError } from "./types";
import type { AIFillOptions, AIFormFillerResult } from "./types";

// ---------------------------------------------------------------------------
// Stage 2: Filters + Operations — prompt + schema
// ---------------------------------------------------------------------------

export const STAGE2_JSON_SCHEMA = {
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
    deleteProperties: {
      type: "array",
      items: {
        type: "object",
        properties: {
          key: {
            type: "string",
            description: "Property name to delete or remove values from.",
          },
          deleteMode: {
            type: "string",
            enum: ["property", "values"],
            description:
              '"property" deletes the entire key; "values" removes specific values from a list property.',
          },
          valuesToRemove: {
            type: "array",
            items: { type: "string" },
            description:
              "Values to remove when deleteMode is 'values'. Empty array when deleteMode is 'property'.",
          },
        },
        required: ["key", "deleteMode", "valuesToRemove"],
        additionalProperties: false,
      },
    },
    setProperties: {
      type: "array",
      items: {
        type: "object",
        properties: {
          key: { type: "string", description: "Property name to set." },
          valueType: {
            type: "string",
            enum: [
              "string",
              "number",
              "boolean",
              "list",
              "date",
              "datetime",
              "object",
            ],
          },
          value: {
            type: "string",
            description:
              'The value as a string. For number: "42". For boolean: "true"/"false". For list: JSON array string \'["a","b"]\'. For date: "2024-01-15". For datetime: "2024-01-15T09:00". For object: JSON string. For string: the literal value. Empty string if using transformExpression instead.',
          },
          listMode: {
            type: "string",
            enum: ["replace", "append"],
            description:
              "For list values: 'replace' overwrites, 'append' adds to existing.",
          },
          transformExpression: {
            type: "string",
            description:
              "Expression evaluated per-file with all frontmatter properties available as variables. Use instead of value when the result depends on other properties. e.g., 'readCount + listenCount'. Empty string if using a literal value.",
          },
        },
        required: [
          "key",
          "valueType",
          "value",
          "listMode",
          "transformExpression",
        ],
        additionalProperties: false,
      },
    },
  },
  required: [
    "filenameFilter",
    "frontmatterFilter",
    "contentFilter",
    "deleteProperties",
    "setProperties",
  ],
  additionalProperties: false,
};

export function buildStage2SystemPrompt(propertyContext: string): string {
  return `You are a form-filling assistant for an Obsidian plugin called "Batch Properties Manipulator". The user describes what they want to do with their vault's frontmatter properties in natural language, and you produce a JSON object that populates the plugin's form fields.

The target directory has already been identified. Your job is to fill in the filters and operations.

## Property Analysis (from the target directory)
The following properties actually exist in the target directory. Use these EXACT property names — do not guess or invent property names.

${propertyContext}

## Filters (all are expression strings, ANDed together)
- \`filenameFilter\`: Expression on the filename. Available methods: includes("text"), startsWith("text"), endsWith("text"), matches(/regex/). Variable: filePath. Chain with && / ||.
  Example: startsWith("2024-") && includes("draft")
- \`frontmatterFilter\`: Expression using property names directly as variables. Chain with && / ||.
  Example: status === 'draft' && category !== undefined
- \`contentFilter\`: Expression on the note body. Same methods as filenameFilter (includes, startsWith, endsWith, matches). This is slow — only use if the user explicitly mentions filtering by content.

Leave filter strings empty ("") if not needed.

## Delete Properties
Array of objects:
- \`key\`: property name to delete (must be an EXACT property name from the analysis above)
- \`deleteMode\`: "property" (delete entire key) or "values" (remove specific values from a list)
- \`valuesToRemove\`: array of strings — values to remove when deleteMode is "values"; empty array [] when "property"

## Set Properties
Array of objects:
- \`key\`: property name (use exact names from the analysis when referring to existing properties)
- \`valueType\`: one of "string", "number", "boolean", "list", "date", "datetime", "object"
- \`value\`: always a string. Encoding:
  - string: literal value, e.g. "hello"
  - number: e.g. "42"
  - boolean: "true" or "false"
  - list: JSON array string, e.g. '["tag1","tag2"]'
  - date: "2024-01-15"
  - datetime: "2024-01-15T09:00"
  - object: JSON string, e.g. '{"nested":"value"}'
  - Empty string "" if using transformExpression instead
- \`listMode\`: "replace" (overwrite) or "append" (add to existing). Only relevant for list type; use "replace" as default for non-list types.
- \`transformExpression\`: An expression evaluated per-file with all frontmatter properties available as variables. Use this instead of \`value\` when the property's new value depends on other properties. Example: "readCount + listenCount + watchedCount". Leave as empty string "" when using a literal value.

## Rules
1. Prefer simple delete/set operations with literal values when possible.
2. Use \`transformExpression\` only when the new value depends on other properties.
3. Use empty strings and empty arrays for unused fields.
4. Only set fields that the user's request requires.
5. Do not invent filter conditions the user didn't ask for.
6. When the user says "all files" or "everything", use no filters.
7. The user's description of property names may not match exactly — find the closest match from the property analysis above.

## Examples

**Example 1**
Property analysis context:
- status (20 files, values vary)
- type (20 files, all = "meeting")
- tags (15 files, values vary)
- priority (10 files, values vary)

User request: "For all meeting notes, set status to 'reviewed' and remove the 'draft' tag from the tags list"

Response:
\`\`\`json
{
  "filenameFilter": "",
  "frontmatterFilter": "type === 'meeting'",
  "contentFilter": "",
  "deleteProperties": [
    {
      "key": "tags",
      "deleteMode": "values",
      "valuesToRemove": ["draft"]
    }
  ],
  "setProperties": [
    {
      "key": "status",
      "valueType": "string",
      "value": "reviewed",
      "listMode": "replace",
      "transformExpression": ""
    }
  ]
}
\`\`\`

**Example 2**
Property analysis context:
- title (30 files, values vary)
- status (25 files, values vary)

User request: "Add a priority number set to 1 and a reviewed boolean set to true on everything"

Response:
\`\`\`json
{
  "filenameFilter": "",
  "frontmatterFilter": "",
  "contentFilter": "",
  "deleteProperties": [],
  "setProperties": [
    {
      "key": "priority",
      "valueType": "number",
      "value": "1",
      "listMode": "replace",
      "transformExpression": ""
    },
    {
      "key": "reviewed",
      "valueType": "boolean",
      "value": "true",
      "listMode": "replace",
      "transformExpression": ""
    }
  ]
}
\`\`\`

**Example 3**
Property analysis context:
- readCount (20 files, values vary)
- listenCount (20 files, values vary)
- watchedCount (15 files, values vary)
- total (10 files, values vary)

User request: "Set total to the sum of readCount, listenCount, and watchedCount"

Response:
\`\`\`json
{
  "filenameFilter": "",
  "frontmatterFilter": "",
  "contentFilter": "",
  "deleteProperties": [],
  "setProperties": [
    {
      "key": "total",
      "valueType": "number",
      "value": "",
      "listMode": "replace",
      "transformExpression": "readCount + listenCount + watchedCount"
    }
  ]
}
\`\`\``;
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

export async function fillFormWithAI(
  options: AIFillOptions,
): Promise<AIFormFillerResult> {
  if (!options.userPrompt.trim()) {
    throw new AIFormFillerError(
      "Please enter a description of what you want to do.",
    );
  }

  const { directory, propertyContext, enrichedPrompt } =
    await resolveDirectoryAndAnalyze(options);

  options.onProgress?.({
    stage: "operations",
    message: "Filling operations...",
  });

  const content = await callAIWithErrorWrapping(
    options.provider,
    options.apiKey,
    options.model,
    buildStage2SystemPrompt(propertyContext),
    STAGE2_JSON_SCHEMA as Record<string, unknown>,
    "batch_operation",
    enrichedPrompt,
    "Operations",
  );

  try {
    const parsed = JSON.parse(content) as Omit<
      AIFormFillerResult,
      "folderPath" | "includeSubfolders"
    >;
    return {
      folderPath: directory.folderPath,
      includeSubfolders: directory.includeSubfolders,
      ...parsed,
    };
  } catch {
    throw new AIFormFillerError(
      "Failed to parse AI response. Please try again.",
    );
  }
}
