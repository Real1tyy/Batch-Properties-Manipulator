import type { App, RequestUrlResponse } from "obsidian";
import { requestUrl } from "obsidian";
import { AI_DEFAULTS } from "../constants";
import type { AIProvider } from "../constants";
import {
  STAGE1_JSON_SCHEMA,
  STAGE1_SYSTEM_PROMPT,
  STAGE2_JSON_SCHEMA,
  buildStage2SystemPrompt,
  SCOPE_ONLY_JSON_SCHEMA,
  buildScopeOnlySystemPrompt,
} from "./ai-prompts";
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

export interface AIScopeResult {
  folderPath: string;
  includeSubfolders: boolean;
  filenameFilter: string;
  frontmatterFilter: string;
  contentFilter: string;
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

// --- Types ---

interface Stage1Result {
  folderPath: string;
  includeSubfolders: boolean;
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

export interface AIFillOptions {
  app: App;
  apiKey: string;
  model: string;
  provider: AIProvider;
  userPrompt: string;
  currentFolderPath: string;
  currentIncludeSubfolders: boolean;
  onProgress?: (progress: AIFillProgress) => void;
  customPrompts?: Array<{ title: string; content: string }>;
}

function enrichPrompt(
  userPrompt: string,
  customPrompts?: Array<{ title: string; content: string }>,
): string {
  if (!customPrompts || customPrompts.length === 0) return userPrompt;
  const contextBlock = customPrompts
    .map((p) => `### ${p.title}\n${p.content}`)
    .join("\n\n");
  return `## Custom Context\n${contextBlock}\n\n---\nUser request: ${userPrompt}`;
}

async function resolveDirectoryAndAnalyze(
  options: AIFillOptions,
): Promise<{
  directory: Stage1Result;
  propertyContext: string;
  enrichedPrompt: string;
}> {
  const {
    app,
    apiKey,
    model,
    provider,
    userPrompt,
    currentFolderPath,
    currentIncludeSubfolders,
    onProgress,
    customPrompts,
  } = options;

  const enrichedPrompt = enrichPrompt(userPrompt, customPrompts);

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

  onProgress?.({ stage: "analysis", message: "Analyzing properties..." });
  const analysis = await analyzeProperties(app, {
    scope: directory.folderPath.trim() ? "folder" : "vault",
    scopePath: directory.folderPath,
    includeSubfolders: directory.includeSubfolders,
  });

  return {
    directory,
    propertyContext: formatPropertyAnalysis(analysis),
    enrichedPrompt,
  };
}

function callAIWithErrorWrapping(
  provider: AIProvider,
  apiKey: string,
  model: string,
  systemPrompt: string,
  schema: Record<string, unknown>,
  schemaName: string,
  userPrompt: string,
  errorPrefix: string,
): Promise<string> {
  return callAI(
    provider,
    apiKey,
    model,
    systemPrompt,
    schema,
    schemaName,
    userPrompt,
  ).catch((error: unknown) => {
    if (error instanceof AIFormFillerError) {
      throw new AIFormFillerError(
        `${errorPrefix}: ${error.message}`,
        error.statusCode,
      );
    }
    throw new AIFormFillerError(
      `${errorPrefix}: Failed to parse AI response. Please try again.`,
    );
  });
}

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

export async function fillScopeWithAI(
  options: AIFillOptions,
): Promise<AIScopeResult> {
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

  try {
    const filters = JSON.parse(content) as {
      filenameFilter: string;
      frontmatterFilter: string;
      contentFilter: string;
    };
    return {
      folderPath: directory.folderPath,
      includeSubfolders: directory.includeSubfolders,
      ...filters,
    };
  } catch {
    throw new AIFormFillerError(
      "Failed to parse AI response. Please try again.",
    );
  }
}
