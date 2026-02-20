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
  DEFAULT_MODEL: "claude-sonnet-4-6",
  MODEL_OPTIONS: {
    "claude-opus-4-6": {
      label: "Claude Opus 4.6 (best quality)",
      provider: "anthropic",
    },
    "claude-sonnet-4-6": {
      label: "Claude Sonnet 4.6 (recommended)",
      provider: "anthropic",
    },
    "claude-haiku-4-5": {
      label: "Claude Haiku 4.5 (fast, cheap)",
      provider: "anthropic",
    },
    "gpt-4o-mini": { label: "GPT-4o Mini (fast, cheap)", provider: "openai" },
    "gpt-4o": { label: "GPT-4o (best quality, OpenAI)", provider: "openai" },
  } as Record<string, AIModelOption>,
} as const;

export const SETTINGS_DEFAULTS = {
  HISTORY_LIMIT: 20,
  PROPERTY_CONCURRENCY: 5,
  DELETION_CONCURRENCY: 5,
  DEFAULT_MODEL: AI_DEFAULTS.DEFAULT_MODEL,
} as const;
