import { z } from "zod";
import { SETTINGS_DEFAULTS } from "../constants";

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
  openaiApiKeySecretName: z.string().default(""),
  anthropicApiKeySecretName: z.string().default(""),
  aiModel: z.string().default(SETTINGS_DEFAULTS.DEFAULT_MODEL),
});

export type BatchPropertiesManipulatorSettings = z.infer<
  typeof BatchPropertiesManipulatorSettingsSchema
>;
