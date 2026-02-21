import type { App, RequestUrlResponse } from "obsidian";
import { requestUrl } from "obsidian";
import { AI_DEFAULTS } from "../constants";
import type { AIProvider } from "../constants";
import { analyzeProperties } from "./property-analyzer";
import type { AnalysisResult } from "./property-analyzer";

export interface AIFormFillerResult {
  folderPath: string;
  includeSubfolders: boolean;
  filenameFilter: string;
  frontmatterFilter: string;
  contentFilter: string;
  deleteProperties: Array<{
    key: string;
    deleteMode: "property" | "values";
    valuesToRemove: string[];
  }>;
  setProperties: Array<{
    key: string;
    valueType:
      | "string"
      | "number"
      | "boolean"
      | "list"
      | "date"
      | "datetime"
      | "object";
    value: string;
    listMode: "replace" | "append";
  }>;
  transformCode: string;
}

export interface AIFillProgress {
  stage: "directory" | "analysis" | "operations";
  message: string;
}

export class AIFormFillerError extends Error {
  constructor(
    message: string,
    public readonly statusCode?: number,
  ) {
    super(message);
    this.name = "AIFormFillerError";
  }
}

// --- Stage 1: Directory identification ---

interface Stage1Result {
  folderPath: string;
  includeSubfolders: boolean;
}

const STAGE1_JSON_SCHEMA = {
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

const STAGE1_SYSTEM_PROMPT = `You are a directory-identification assistant for an Obsidian plugin. The user describes a batch operation they want to perform on their vault. Your ONLY job is to identify which directory to target.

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

// --- Stage 2: Filters + Operations ---

const STAGE2_JSON_SCHEMA = {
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

function buildStage2SystemPrompt(propertyContext: string): string {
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

// --- Directory tree builder ---

function buildDirectoryTree(app: App): string {
  const files = app.vault.getMarkdownFiles();
  const folderPaths = new Set<string>();

  for (const file of files) {
    const lastSlash = file.path.lastIndexOf("/");
    if (lastSlash > 0) {
      const folder = file.path.substring(0, lastSlash);
      folderPaths.add(folder);
      // Add parent folders too
      let parent = folder;
      while (parent.includes("/")) {
        parent = parent.substring(0, parent.lastIndexOf("/"));
        folderPaths.add(parent);
      }
    }
  }

  const sorted = Array.from(folderPaths).sort();

  if (sorted.length === 0) {
    return "The vault has no subdirectories — all files are at the root level.\n\nFlat path list:\n(none)";
  }

  // Build indented tree
  const treeLines: string[] = [];
  for (const path of sorted) {
    const depth = path.split("/").length - 1;
    const name = path.substring(path.lastIndexOf("/") + 1);
    treeLines.push(`${"  ".repeat(depth)}${name}/`);
  }

  // Flat list for exact matching
  const flatList = sorted.join("\n");

  return `Directory tree:\n${treeLines.join("\n")}\n\nFlat path list (use these exact paths):\n${flatList}`;
}

// --- Property analysis formatter ---

function formatPropertyAnalysis(analysis: AnalysisResult): string {
  if (analysis.properties.length === 0) {
    return `${analysis.matchedFileCount} files in scope. No frontmatter properties found.`;
  }

  const lines: string[] = [
    `${analysis.matchedFileCount} files in scope, ${analysis.properties.length} unique properties:`,
    "",
  ];

  for (const stat of analysis.properties) {
    let valueInfo: string;
    if (stat.hasSharedValue) {
      const display =
        stat.sharedValue === null || stat.sharedValue === undefined
          ? "null"
          : typeof stat.sharedValue === "object"
            ? JSON.stringify(stat.sharedValue)
            : String(stat.sharedValue);
      valueInfo = `all = ${display}`;
    } else {
      valueInfo = "varies";
    }
    lines.push(`- "${stat.key}" (${stat.fileCount} files, ${valueInfo})`);
  }

  return lines.join("\n");
}

// --- AI API calls ---

async function callOpenAI(
  apiKey: string,
  model: string,
  systemPrompt: string,
  schema: Record<string, unknown>,
  schemaName: string,
  userPrompt: string,
): Promise<string> {
  const response = await requestUrl({
    url: AI_DEFAULTS.OPENAI_API_URL,
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
      response_format: {
        type: "json_schema",
        json_schema: { name: schemaName, strict: true, schema },
      },
    }),
    throw: false,
  });

  handleHTTPError(response, "OpenAI");

  const data = response.json as {
    choices?: Array<{ message?: { content?: string } }>;
  };

  const content = data.choices?.[0]?.message?.content;
  if (!content) {
    throw new AIFormFillerError(
      "Empty response from OpenAI. Please try again.",
    );
  }
  return content;
}

async function callAnthropic(
  apiKey: string,
  model: string,
  systemPrompt: string,
  schema: Record<string, unknown>,
  _schemaName: string,
  userPrompt: string,
): Promise<string> {
  const response = await requestUrl({
    url: AI_DEFAULTS.ANTHROPIC_API_URL,
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": AI_DEFAULTS.ANTHROPIC_VERSION,
    },
    body: JSON.stringify({
      model,
      max_tokens: 4096,
      system: systemPrompt,
      messages: [{ role: "user", content: userPrompt }],
      output_config: {
        format: {
          type: "json_schema",
          schema,
        },
      },
    }),
    throw: false,
  });

  handleHTTPError(response, "Anthropic");

  const data = response.json as {
    content?: Array<{ type: string; text?: string }>;
  };

  const textBlock = data.content?.find((b) => b.type === "text");
  if (!textBlock?.text) {
    throw new AIFormFillerError(
      "Empty response from Anthropic. Please try again.",
    );
  }
  return textBlock.text;
}

function callAI(
  provider: AIProvider,
  apiKey: string,
  model: string,
  systemPrompt: string,
  schema: Record<string, unknown>,
  schemaName: string,
  userPrompt: string,
): Promise<string> {
  return provider === "anthropic"
    ? callAnthropic(apiKey, model, systemPrompt, schema, schemaName, userPrompt)
    : callOpenAI(apiKey, model, systemPrompt, schema, schemaName, userPrompt);
}

function handleHTTPError(response: RequestUrlResponse, provider: string): void {
  if (response.status === 401) {
    throw new AIFormFillerError(
      `Invalid API key. Check your ${provider} API key in settings.`,
      401,
    );
  }
  if (response.status === 429) {
    throw new AIFormFillerError(
      "Rate limit exceeded. Please wait a moment and try again.",
      429,
    );
  }
  if (response.status < 200 || response.status >= 300) {
    let detail = "";
    try {
      const body = response.json as { error?: { message?: string } };
      if (body?.error?.message) {
        detail = `: ${body.error.message}`;
      }
    } catch {
      /* response may not be JSON */
    }
    throw new AIFormFillerError(
      `${provider} API error ${response.status}${detail}`,
      response.status,
    );
  }
}

// --- Main flow ---

async function resolveDirectory(
  app: App,
  apiKey: string,
  model: string,
  provider: AIProvider,
  userPrompt: string,
  currentFolderPath: string,
  currentIncludeSubfolders: boolean,
): Promise<Stage1Result> {
  // Fast path: directory already set — skip the AI call entirely.
  // The user opened the modal scoped to this folder; no need to ask the AI.
  if (currentFolderPath.trim()) {
    return {
      folderPath: currentFolderPath,
      includeSubfolders: currentIncludeSubfolders,
    };
  }

  // Slow path: no directory set — ask the AI to identify one.
  const directoryTree = buildDirectoryTree(app);
  const currentDirContext =
    "Currently selected directory: (entire vault — no directory selected)";
  const stage1Prompt = `${userPrompt}\n\n---\n\n${currentDirContext}\n\n${directoryTree}`;

  try {
    const content = await callAI(
      provider,
      apiKey,
      model,
      STAGE1_SYSTEM_PROMPT,
      STAGE1_JSON_SCHEMA as Record<string, unknown>,
      "directory_identification",
      stage1Prompt,
    );
    return JSON.parse(content) as Stage1Result;
  } catch (error) {
    if (error instanceof AIFormFillerError) {
      throw new AIFormFillerError(
        `Directory identification: ${error.message}`,
        error.statusCode,
      );
    }
    throw new AIFormFillerError(
      "Directory identification: Failed to parse AI response. Please try again.",
    );
  }
}

export async function fillFormWithAI(
  app: App,
  apiKey: string,
  model: string,
  provider: AIProvider,
  userPrompt: string,
  currentFolderPath: string,
  currentIncludeSubfolders: boolean,
  onProgress?: (progress: AIFillProgress) => void,
  customPrompts?: Array<{ title: string; content: string }>,
): Promise<AIFormFillerResult> {
  if (!userPrompt.trim()) {
    throw new AIFormFillerError(
      "Please enter a description of what you want to do.",
    );
  }

  // Build enriched prompt with custom context prepended
  let enrichedPrompt = userPrompt;
  if (customPrompts && customPrompts.length > 0) {
    const contextBlock = customPrompts
      .map((p) => `### ${p.title}\n${p.content}`)
      .join("\n\n");
    enrichedPrompt = `## Custom Context\n${contextBlock}\n\n---\nUser request: ${userPrompt}`;
  }

  // Step 1: Resolve target directory (skips AI call when directory is already set)
  onProgress?.({
    stage: "directory",
    message: "Identifying target directory...",
  });

  const directory = await resolveDirectory(
    app,
    apiKey,
    model,
    provider,
    enrichedPrompt,
    currentFolderPath,
    currentIncludeSubfolders,
  );

  // Step 2: Analyze properties in the target directory
  onProgress?.({ stage: "analysis", message: "Analyzing properties..." });

  const analysis = await analyzeProperties(app, {
    scope: directory.folderPath.trim() ? "folder" : "vault",
    scopePath: directory.folderPath,
    includeSubfolders: directory.includeSubfolders,
  });

  const propertyContext = formatPropertyAnalysis(analysis);

  // Step 3: Fill filters + operations (single AI call with real property context)
  onProgress?.({ stage: "operations", message: "Filling operations..." });

  const stage2SystemPrompt = buildStage2SystemPrompt(propertyContext);
  let stage2Content: string;
  try {
    stage2Content = await callAI(
      provider,
      apiKey,
      model,
      stage2SystemPrompt,
      STAGE2_JSON_SCHEMA as Record<string, unknown>,
      "batch_operation",
      enrichedPrompt,
    );
  } catch (error) {
    if (error instanceof AIFormFillerError) {
      throw new AIFormFillerError(
        `Operations: ${error.message}`,
        error.statusCode,
      );
    }
    throw new AIFormFillerError(
      "Operations: Failed to parse AI response. Please try again.",
    );
  }

  try {
    const stage2 = JSON.parse(stage2Content) as Omit<
      AIFormFillerResult,
      "folderPath" | "includeSubfolders"
    >;

    return {
      folderPath: directory.folderPath,
      includeSubfolders: directory.includeSubfolders,
      ...stage2,
    };
  } catch {
    throw new AIFormFillerError(
      "Failed to parse AI response. Please try again.",
    );
  }
}
