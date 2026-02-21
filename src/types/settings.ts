import { z } from "zod";
import { SETTINGS_DEFAULTS } from "../constants";

export const CustomPromptSchema = z.object({
  id: z.string(),
  title: z.string(),
  content: z.string(),
});

export type CustomPrompt = z.infer<typeof CustomPromptSchema>;

export const BatchPropertiesManipulatorSettingsSchema = z.object({
  historyLimit: z
    .number()
    .int()
    .min(1)
    .max(100)
    .default(SETTINGS_DEFAULTS.HISTORY_LIMIT),
  propertyConcurrency: z
    .number()
    .int()
    .min(1)
    .max(20)
    .default(SETTINGS_DEFAULTS.PROPERTY_CONCURRENCY),
  deletionConcurrency: z
    .number()
    .int()
    .min(1)
    .max(20)
    .default(SETTINGS_DEFAULTS.DELETION_CONCURRENCY),
  fileListPageSize: z
    .number()
    .int()
    .min(10)
    .max(500)
    .default(SETTINGS_DEFAULTS.FILE_LIST_PAGE_SIZE),
  aiEnabled: z.boolean().default(true),
  openaiApiKeySecretName: z.string().default(""),
  anthropicApiKeySecretName: z.string().default(""),
  aiModel: z.string().default(SETTINGS_DEFAULTS.DEFAULT_MODEL),
  customPrompts: z.array(CustomPromptSchema).default([]),
});

export type BatchPropertiesManipulatorSettings = z.infer<
  typeof BatchPropertiesManipulatorSettingsSchema
>;
