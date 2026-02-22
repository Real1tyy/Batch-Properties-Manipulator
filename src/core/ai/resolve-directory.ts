import type { App } from "obsidian";
import type { AIProvider } from "../../constants";
import { analyzeProperties } from "../property-analyzer";
import { callAI } from "./client";
import { AIFormFillerError } from "./types";
import type { AIFillOptions, Stage1Result } from "./types";
import {
  buildDirectoryTree,
  enrichPrompt,
  formatPropertyAnalysis,
} from "./vault-context";

// ---------------------------------------------------------------------------
// Stage 1: Directory identification — prompt + schema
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
// Stage 1: resolve directory + analyze properties
// ---------------------------------------------------------------------------

export async function resolveDirectory(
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

export async function resolveDirectoryAndAnalyze(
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
