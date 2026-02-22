import type { ValueType, ValueFields } from "../types";

interface ValueTypeEntry {
  resolve: (state: ValueFields) => unknown;
  parseAI: (rawValue: string, target: ValueFields) => void;
  formatPreview: (state: ValueFields) => string;
}

export const VALUE_TYPE_CONFIG: Record<ValueType, ValueTypeEntry> = {
  string: {
    resolve: (s) => s.stringValue,
    parseAI: (v, t) => {
      t.stringValue = v;
    },
    formatPreview: (s) => s.stringValue || '""',
  },
  date: {
    resolve: (s) => s.stringValue,
    parseAI: (v, t) => {
      t.stringValue = v;
    },
    formatPreview: (s) => s.stringValue || '""',
  },
  datetime: {
    resolve: (s) => s.stringValue,
    parseAI: (v, t) => {
      t.stringValue = v;
    },
    formatPreview: (s) => s.stringValue || '""',
  },
  number: {
    resolve: (s) => (s.numberValue === "" ? 0 : Number(s.numberValue)),
    parseAI: (v, t) => {
      t.numberValue = v;
    },
    formatPreview: (s) => s.numberValue || "0",
  },
  boolean: {
    resolve: (s) => s.booleanValue,
    parseAI: (v, t) => {
      t.booleanValue = v === "true";
    },
    formatPreview: (s) => String(s.booleanValue),
  },
  list: {
    resolve: (s) => s.listValues.filter((v) => v.trim() !== ""),
    parseAI: (v, t) => {
      try {
        const parsed = JSON.parse(v) as string[];
        t.listValues =
          Array.isArray(parsed) && parsed.length > 0
            ? parsed.map(String)
            : [""];
      } catch {
        t.listValues = [v];
      }
    },
    formatPreview: (s) => {
      const items = s.listValues.filter((v) => v.trim() !== "");
      return `[${items.length} item${items.length === 1 ? "" : "s"}]`;
    },
  },
  object: {
    resolve: (s) => JSON.parse(s.objectValue),
    parseAI: (v, t) => {
      t.objectValue = v;
    },
    formatPreview: (s) => (s.objectValue ? "{ ... }" : "{}"),
  },
  transform: {
    resolve: (s) => s.transformExpression,
    parseAI: (v, t) => {
      t.transformExpression = v;
    },
    formatPreview: (s) => {
      const expr = s.transformExpression;
      if (!expr) return 'ƒ ""';
      const truncated = expr.length > 25 ? expr.slice(0, 25) + "…" : expr;
      return `ƒ ${truncated}`;
    },
  },
};
