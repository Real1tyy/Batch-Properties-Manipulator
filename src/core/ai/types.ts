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
    transformExpression: string;
  }>;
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

export interface Stage1Result {
  folderPath: string;
  includeSubfolders: boolean;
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

import type { App } from "obsidian";
import type { AIProvider } from "../../constants";
