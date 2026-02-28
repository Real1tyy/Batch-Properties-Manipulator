import { z } from "zod";
import type { App } from "obsidian";
import type { AIProvider } from "../../constants";

// ── Zod Schemas ──────────────────────────────────────────────────────────

export const ScopeResultSchema = z.object({
  folderPath: z.string(),
  includeSubfolders: z.boolean(),
  filenameFilter: z.string(),
  frontmatterFilter: z.string(),
  contentFilter: z.string(),
});

export const FormFillerResultSchema = ScopeResultSchema.extend({
  deleteProperties: z.array(
    z.object({
      key: z.string(),
      deleteMode: z.enum(["property", "values"]),
      valuesToRemove: z.array(z.string()),
    }),
  ),
  setProperties: z.array(
    z.object({
      key: z.string(),
      valueType: z.enum([
        "string",
        "number",
        "boolean",
        "list",
        "date",
        "datetime",
        "object",
      ]),
      value: z.string(),
      listMode: z.enum(["replace", "append"]),
      transformExpression: z.string(),
    }),
  ),
});

export const OrderResultSchema = ScopeResultSchema.extend({
  propertyOrder: z.array(z.string()),
});

// ── Inferred Types ───────────────────────────────────────────────────────

export type FormFillerResult = z.infer<typeof FormFillerResultSchema>;
export type ScopeResult = z.infer<typeof ScopeResultSchema>;
export type OrderResult = z.infer<typeof OrderResultSchema>;

// ── Other Types ──────────────────────────────────────────────────────────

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
