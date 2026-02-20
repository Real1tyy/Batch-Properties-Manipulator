export const PLUGIN_ID = "batch-properties-manipulator";

export const COMMAND_IDS = {
  UNDO: "batch-properties-manipulator:undo",
  REDO: "batch-properties-manipulator:redo",
  OPEN_HISTORY: "batch-properties-manipulator:open-history",
} as const;

export type AIProvider = "openai" | "anthropic";

export interface AIModelOption {
  label: string;
  provider: AIProvider;
}

export const AI_DEFAULTS = {
  OPENAI_API_URL: "https://api.openai.com/v1/chat/completions",
  ANTHROPIC_API_URL: "https://api.anthropic.com/v1/messages",
  ANTHROPIC_VERSION: "2023-06-01",
  DEFAULT_MODEL: "claude-sonnet-4-5-20250929",
  MODEL_OPTIONS: {
    "claude-sonnet-4-5-20250929": {
      label: "Claude Sonnet 4.5 (recommended)",
      provider: "anthropic",
    },
    "gpt-4o-mini": { label: "GPT-4o Mini (fast, cheap)", provider: "openai" },
    "gpt-4o": { label: "GPT-4o (best quality)", provider: "openai" },
  } as Record<string, AIModelOption>,
} as const;

export const SETTINGS_DEFAULTS = {
  HISTORY_LIMIT: 20,
  PROPERTY_CONCURRENCY: 5,
  DELETION_CONCURRENCY: 5,
  DEFAULT_MODEL: AI_DEFAULTS.DEFAULT_MODEL,
} as const;
