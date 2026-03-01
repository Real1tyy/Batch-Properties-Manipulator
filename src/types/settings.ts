import { z } from "zod";
import { SETTINGS_DEFAULTS } from "../constants";

export const CustomPromptSchema = z.object({
  id: z.string(),
  title: z.string(),
  content: z.string(),
});

export type CustomPrompt = z.infer<typeof CustomPromptSchema>;

export const BatchPresetSchema = z.object({
  id: z.string(),
  name: z.string(),
  mode: z.enum(["properties", "deleteFiles", "orderProperties"]),
  folderPath: z.string(),
  includeSubfolders: z.boolean(),
  filter: z.object({
    filenameJs: z.string(),
    frontmatterJs: z.string(),
    contentJs: z.string(),
  }),
  propertyActions: z
    .array(
      z.object({
        key: z.string(),
        action: z.unknown(),
      }),
    )
    .optional(),
  setPairs: z.array(z.unknown()).optional(),
  propertyOrder: z.array(z.string()).optional(),
  createdAt: z.number(),
  updatedAt: z.number().optional(),
});

export type BatchPreset = z.infer<typeof BatchPresetSchema>;

export const NotesManipulatorSettingsSchema = z.object({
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
    .max(50)
    .default(SETTINGS_DEFAULTS.PROPERTY_CONCURRENCY),
  deletionConcurrency: z
    .number()
    .int()
    .min(1)
    .max(50)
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
  editPropertiesPresets: z.array(BatchPresetSchema).default([]),
  deleteFilesPresets: z.array(BatchPresetSchema).default([]),
  orderPropertiesPresets: z.array(BatchPresetSchema).default([]),
});

export type NotesManipulatorSettings = z.infer<
  typeof NotesManipulatorSettingsSchema
>;
