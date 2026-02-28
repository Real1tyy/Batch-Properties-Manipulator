import { callAIWithErrorWrapping } from "./client";
import { resolveDirectoryAndAnalyze } from "./resolve-directory";
import { AIFormFillerError } from "./types";
import type { AIFillOptions } from "./types";
import { ScopeResultSchema } from "./types";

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
  return `You are a form-filling assistant for an Obsidian plugin called "Notes Manipulator". The user describes which files they want to target, and you produce a JSON object with filter expressions to select those files.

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
4. The user's description of property names may not match exactly — find the closest match from the property analysis above.

## Examples

**Example 1**
Property analysis context:
- status (10 files, values vary)
- type (10 files, all = "note")
- tags (8 files, values vary)

User request: "All daily notes from 2025 that are still marked as draft"

Response:
\`\`\`json
{
  "filenameFilter": "startsWith('2025-')",
  "frontmatterFilter": "status === 'draft'",
  "contentFilter": ""
}
\`\`\`

**Example 2**
Property analysis context:
- tags (15 files, values vary)
- category (12 files, values vary)
- author (10 files, values vary)

User request: "Notes that mention 'Project Alpha' in the body and have the tag 'work'"

Response:
\`\`\`json
{
  "filenameFilter": "",
  "frontmatterFilter": "Array.isArray(tags) && tags.includes('work')",
  "contentFilter": "includes('Project Alpha')"
}
\`\`\``;
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

export async function fillScopeWithAI(options: AIFillOptions) {
  if (!options.userPrompt.trim()) {
    throw new AIFormFillerError(
      "Please enter a description of which files to target.",
    );
  }

  const { directory, propertyContext, enrichedPrompt } =
    await resolveDirectoryAndAnalyze(options);

  options.onProgress?.({ stage: "operations", message: "Filling filters..." });

  const content = await callAIWithErrorWrapping(
    options.provider,
    options.apiKey,
    options.model,
    buildScopeOnlySystemPrompt(propertyContext),
    SCOPE_ONLY_JSON_SCHEMA as Record<string, unknown>,
    "scope_filters",
    enrichedPrompt,
    "Filters",
  );

  let json: Record<string, unknown>;
  try {
    json = JSON.parse(content) as Record<string, unknown>;
  } catch {
    throw new AIFormFillerError(
      "Failed to parse AI response. Please try again.",
    );
  }

  const result = ScopeResultSchema.safeParse({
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
