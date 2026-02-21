/**
 * All AI prompt templates and JSON schemas for the AI form filler.
 *
 * Separated from ai-form-filler.ts to make prompt engineering easier —
 * edit prompts here without touching the orchestration logic.
 */

// ---------------------------------------------------------------------------
// Stage 1: Directory identification
// ---------------------------------------------------------------------------

export const STAGE1_JSON_SCHEMA = {
  type: "object",
  properties: {
    folderPath: {
      type: "string",
      description:
        'Folder path from the directory tree, or empty string "" for the entire vault.',
    },
    includeSubfolders: {
      type: "boolean",
      description:
        "Whether to include subfolders when a folder path is specified.",
    },
  },
  required: ["folderPath", "includeSubfolders"],
  additionalProperties: false,
};

export const STAGE1_SYSTEM_PROMPT = `You are a directory-identification assistant for an Obsidian plugin. The user describes a batch operation they want to perform on their vault. Your ONLY job is to identify which directory to target.

You will receive:
1. A tree of all directories in the user's vault
2. A flat list of all directory paths for exact matching
3. The currently selected directory in the modal (if any)
4. The user's natural-language description

## Rules
1. Return the EXACT folder path from the flat list. Do not invent paths.
2. If the user explicitly mentions a folder name, find the closest match in the directory tree.
3. If the user says "all files", "everything", or "entire vault", return folderPath as "" (empty string).
4. If the user does NOT mention any directory at all, use the currently selected directory. The user opened the modal scoped to that directory and expects operations to apply there.
5. Set includeSubfolders to true unless the user explicitly says "only in that folder" or "no subfolders".
6. If multiple folders match, prefer the most specific one that fits the user's description.`;

// ---------------------------------------------------------------------------
// Stage 2: Filters + Operations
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
              'The value as a string. For number: "42". For boolean: "true"/"false". For list: JSON array string \'["a","b"]\'. For date: "2024-01-15". For datetime: "2024-01-15T09:00". For object: JSON string. For string: the literal value.',
          },
          listMode: {
            type: "string",
            enum: ["replace", "append"],
            description:
              "For list values: 'replace' overwrites, 'append' adds to existing.",
          },
        },
        required: ["key", "valueType", "value", "listMode"],
        additionalProperties: false,
      },
    },
    transformCode: {
      type: "string",
      description:
        "JavaScript function body that receives `properties` (object) and must return the modified object. Empty string if not needed.",
    },
  },
  required: [
    "filenameFilter",
    "frontmatterFilter",
    "contentFilter",
    "deleteProperties",
    "setProperties",
    "transformCode",
  ],
  additionalProperties: false,
};

// ---------------------------------------------------------------------------
// Scope-only: Filters without operations (for Delete Files / Order Properties)
// ---------------------------------------------------------------------------

export const SCOPE_ONLY_JSON_SCHEMA = {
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
  },
  required: ["filenameFilter", "frontmatterFilter", "contentFilter"],
  additionalProperties: false,
};

export function buildScopeOnlySystemPrompt(propertyContext: string): string {
  return `You are a form-filling assistant for an Obsidian plugin called "Batch Properties Manipulator". The user describes which files they want to target, and you produce a JSON object with filter expressions to select those files.

The target directory has already been identified. Your ONLY job is to fill in the filters — you do NOT produce any operations (no delete, set, or transform).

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

## Rules
1. Use empty strings for unused filters.
2. Do not invent filter conditions the user didn't ask for.
3. When the user says "all files" or "everything", use no filters (all empty strings).
4. The user's description of property names may not match exactly — find the closest match from the property analysis above.`;
}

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
- \`listMode\`: "replace" (overwrite) or "append" (add to existing). Only relevant for list type; use "replace" as default for non-list types.

## Transform (JavaScript)
- \`transformCode\`: JavaScript function body that receives \`properties\` (an object) and must return the modified object.
- Example: properties.title = properties.title?.toUpperCase(); return properties;
- Use empty string "" if not needed.

## Rules
1. Prefer simple delete/set operations over transforms when possible.
2. Use empty strings and empty arrays for unused fields.
3. Only set fields that the user's request requires.
4. Do not invent filter conditions the user didn't ask for.
5. When the user says "all files" or "everything", use no filters.
6. The user's description of property names may not match exactly — find the closest match from the property analysis above.`;
}
