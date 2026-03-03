import { z } from "zod";
import { SETTINGS_DEFAULTS } from "../constants";
import { FileFilterSchema } from "./filter";
import { ContentReplaceOpSchema, PropertyActionSchema } from "./operations";
import { SetPairStateSchema } from "./form-state";

export const CustomPromptSchema = z.object({
  id: z.string(),
  title: z.string(),
  content: z.string(),
});

export type CustomPrompt = z.infer<typeof CustomPromptSchema>;

export const BatchPresetSchema = z.object({
  id: z.string(),
  name: z.string(),
  mode: z.enum(["properties", "deleteFiles", "orderProperties", "editContent"]),
  folderPath: z.string(),
  includeSubfolders: z.boolean(),
  filter: FileFilterSchema,
  propertyActions: z
    .array(
      z.object({
        key: z.string(),
        action: PropertyActionSchema,
      }),
    )
    .optional(),
  setPairs: z.array(SetPairStateSchema).optional(),
  propertyOrder: z.array(z.string()).optional(),
  contentReplacePairs: z
    .array(
      ContentReplaceOpSchema.pick({ find: true, replace: true, isRegex: true }),
    )
    .optional(),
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
  valueDistributionPageSize: z
    .number()
    .int()
    .min(5)
    .max(100)
    .default(SETTINGS_DEFAULTS.VALUE_DISTRIBUTION_PAGE_SIZE),
  aiEnabled: z.boolean().default(true),
  openaiApiKeySecretName: z.string().default(""),
  anthropicApiKeySecretName: z.string().default(""),
  aiModel: z.string().default(SETTINGS_DEFAULTS.DEFAULT_MODEL),
  customPrompts: z.array(CustomPromptSchema).default([]),
  editPropertiesPresets: z.array(BatchPresetSchema).default([]),
  deleteFilesPresets: z.array(BatchPresetSchema).default([]),
  orderPropertiesPresets: z.array(BatchPresetSchema).default([]),
  editContentPresets: z.array(BatchPresetSchema).default([]),
});

export type NotesManipulatorSettings = z.infer<
  typeof NotesManipulatorSettingsSchema
>;
