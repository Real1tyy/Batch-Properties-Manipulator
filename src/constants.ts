export const PLUGIN_ID = "batch-properties-manipulator";

export const COMMAND_IDS = {
  UNDO: "batch-properties-manipulator:undo",
  REDO: "batch-properties-manipulator:redo",
  OPEN_HISTORY: "batch-properties-manipulator:open-history",
} as const;

export const SETTINGS_DEFAULTS = {
  HISTORY_LIMIT: 20,
  PROPERTY_CONCURRENCY: 5,
  DELETION_CONCURRENCY: 5,
} as const;
