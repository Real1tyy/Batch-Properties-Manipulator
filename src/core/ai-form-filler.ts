import { type RequestUrlResponse, requestUrl } from "obsidian";
import { AI_DEFAULTS } from "../constants";
import type { AIProvider } from "../constants";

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
  }>;
  transformCode: string;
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

const JSON_SCHEMA = {
  type: "object",
  properties: {
    folderPath: {
      type: "string",
      description:
        "Folder path to scope the operation, or empty string for entire vault.",
    },
    includeSubfolders: {
      type: "boolean",
      description:
        "Whether to include subfolders when a folder path is specified.",
    },
    filenameFilter: {
      type: "string",
      description:
        "Expression on the filename. Available: includes(), startsWith(), endsWith(), matches(/regex/), filePath. Chain with && / ||. Empty string if not needed.",
    },
    frontmatterFilter: {
      type: "string",
      description:
        "Expression using property names directly. Chain with && / ||. Empty string if not needed.",
    },
    contentFilter: {
      type: "string",
      description:
        "Expression on the note body. Available: includes(), startsWith(), endsWith(), matches(/regex/). Empty string if not needed.",
    },
    deleteProperties: {
      type: "array",
      items: {
        type: "object",
        properties: {
          key: {
            type: "string",
            description: "Property name to delete or remove values from.",
          },
          deleteMode: {
            type: "string",
            enum: ["property", "values"],
            description:
              '"property" deletes the entire key; "values" removes specific values from a list property.',
          },
          valuesToRemove: {
            type: "array",
            items: { type: "string" },
            description:
              "Values to remove when deleteMode is 'values'. Empty array when deleteMode is 'property'.",
          },
        },
        required: ["key", "deleteMode", "valuesToRemove"],
        additionalProperties: false,
      },
    },
    setProperties: {
      type: "array",
      items: {
        type: "object",
        properties: {
          key: { type: "string", description: "Property name to set." },
          valueType: {
            type: "string",
            enum: [
              "string",
              "number",
              "boolean",
              "list",
              "date",
              "datetime",
              "object",
            ],
          },
          value: {
            type: "string",
            description:
              'The value as a string. For number: "42". For boolean: "true"/"false". For list: JSON array string \'["a","b"]\'. For date: "2024-01-15". For datetime: "2024-01-15T09:00". For object: JSON string. For string: the literal value.',
          },
          listMode: {
            type: "string",
            enum: ["replace", "append"],
            description:
              "For list values: 'replace' overwrites, 'append' adds to existing.",
          },
        },
        required: ["key", "valueType", "value", "listMode"],
        additionalProperties: false,
      },
    },
    transformCode: {
      type: "string",
      description:
        "JavaScript function body that receives `properties` (object) and must return the modified object. Empty string if not needed.",
    },
  },
  required: [
    "folderPath",
    "includeSubfolders",
    "filenameFilter",
    "frontmatterFilter",
    "contentFilter",
    "deleteProperties",
    "setProperties",
    "transformCode",
  ],
  additionalProperties: false,
};

const SYSTEM_PROMPT = `You are a form-filling assistant for an Obsidian plugin called "Batch Properties Manipulator". The user describes what they want to do with their vault's frontmatter properties in natural language, and you produce a JSON object that populates the plugin's form fields.

## Scope
- \`folderPath\`: a folder path (e.g. "Projects/2024") or empty string "" for the entire vault.
- \`includeSubfolders\`: true/false. Only relevant when folderPath is non-empty.

## Filters (all are expression strings, ANDed together)
- \`filenameFilter\`: Expression on the filename. Available methods: includes("text"), startsWith("text"), endsWith("text"), matches(/regex/). Variable: filePath. Chain with && / ||.
  Example: startsWith("2024-") && includes("draft")
- \`frontmatterFilter\`: Expression using property names directly as variables. Chain with && / ||.
  Example: status === 'draft' && category !== undefined
- \`contentFilter\`: Expression on the note body. Same methods as filenameFilter (includes, startsWith, endsWith, matches). This is slow — only use if the user explicitly mentions filtering by content.

Leave filter strings empty ("") if not needed.

## Delete Properties
Array of objects:
- \`key\`: property name to delete
- \`deleteMode\`: "property" (delete entire key) or "values" (remove specific values from a list)
- \`valuesToRemove\`: array of strings — values to remove when deleteMode is "values"; empty array [] when "property"

## Set Properties
Array of objects:
- \`key\`: property name
- \`valueType\`: one of "string", "number", "boolean", "list", "date", "datetime", "object"
- \`value\`: always a string. Encoding:
  - string: literal value, e.g. "hello"
  - number: e.g. "42"
  - boolean: "true" or "false"
  - list: JSON array string, e.g. '["tag1","tag2"]'
  - date: "2024-01-15"
  - datetime: "2024-01-15T09:00"
  - object: JSON string, e.g. '{"nested":"value"}'
- \`listMode\`: "replace" (overwrite) or "append" (add to existing). Only relevant for list type; use "replace" as default for non-list types.

## Transform (JavaScript)
- \`transformCode\`: JavaScript function body that receives \`properties\` (an object) and must return the modified object.
- Example: properties.title = properties.title?.toUpperCase(); return properties;
- Use empty string "" if not needed.

## Rules
1. Prefer simple delete/set operations over transforms when possible.
2. Use empty strings and empty arrays for unused fields.
3. Only set fields that the user's request requires.
4. Do not invent filter conditions the user didn't ask for.
5. When the user says "all files" or "everything", use empty folderPath and no filters.`;

async function callOpenAI(
  apiKey: string,
  model: string,
  userPrompt: string,
): Promise<string> {
  const response = await requestUrl({
    url: AI_DEFAULTS.OPENAI_API_URL,
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: userPrompt },
      ],
      response_format: {
        type: "json_schema",
        json_schema: {
          name: "batch_operation",
          strict: true,
          schema: JSON_SCHEMA,
        },
      },
    }),
    throw: false,
  });

  handleHTTPError(response, "OpenAI");

  const data = response.json as {
    choices?: Array<{ message?: { content?: string } }>;
  };

  const content = data.choices?.[0]?.message?.content;
  if (!content) {
    throw new AIFormFillerError(
      "Empty response from OpenAI. Please try again.",
    );
  }
  return content;
}

async function callAnthropic(
  apiKey: string,
  model: string,
  userPrompt: string,
): Promise<string> {
  const response = await requestUrl({
    url: AI_DEFAULTS.ANTHROPIC_API_URL,
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": AI_DEFAULTS.ANTHROPIC_VERSION,
    },
    body: JSON.stringify({
      model,
      max_tokens: 4096,
      system: SYSTEM_PROMPT,
      messages: [{ role: "user", content: userPrompt }],
      output_config: {
        format: {
          type: "json_schema",
          schema: JSON_SCHEMA,
        },
      },
    }),
    throw: false,
  });

  handleHTTPError(response, "Anthropic");

  const data = response.json as {
    content?: Array<{ type: string; text?: string }>;
  };

  const textBlock = data.content?.find((b) => b.type === "text");
  if (!textBlock?.text) {
    throw new AIFormFillerError(
      "Empty response from Anthropic. Please try again.",
    );
  }
  return textBlock.text;
}

function handleHTTPError(response: RequestUrlResponse, provider: string): void {
  if (response.status === 401) {
    throw new AIFormFillerError(
      `Invalid API key. Check your ${provider} API key in settings.`,
      401,
    );
  }
  if (response.status === 429) {
    throw new AIFormFillerError(
      "Rate limit exceeded. Please wait a moment and try again.",
      429,
    );
  }
  if (response.status < 200 || response.status >= 300) {
    let detail = "";
    try {
      const body = response.json as { error?: { message?: string } };
      if (body?.error?.message) {
        detail = `: ${body.error.message}`;
      }
    } catch {
      /* response may not be JSON */
    }
    throw new AIFormFillerError(
      `${provider} API error ${response.status}${detail}`,
      response.status,
    );
  }
}

export async function fillFormWithAI(
  apiKey: string,
  model: string,
  provider: AIProvider,
  userPrompt: string,
): Promise<AIFormFillerResult> {
  if (!userPrompt.trim()) {
    throw new AIFormFillerError(
      "Please enter a description of what you want to do.",
    );
  }

  const content =
    provider === "anthropic"
      ? await callAnthropic(apiKey, model, userPrompt)
      : await callOpenAI(apiKey, model, userPrompt);

  try {
    return JSON.parse(content) as AIFormFillerResult;
  } catch {
    throw new AIFormFillerError(
      "Failed to parse AI response. Please try again.",
    );
  }
}
