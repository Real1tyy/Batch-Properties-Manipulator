import type { RequestUrlResponse } from "obsidian";
import { requestUrl } from "obsidian";
import { AI_DEFAULTS } from "../../constants";
import type { AIProvider } from "../../constants";
import { AIFormFillerError } from "./types";

export async function callOpenAI(
  apiKey: string,
  model: string,
  systemPrompt: string,
  schema: Record<string, unknown>,
  schemaName: string,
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
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
      response_format: {
        type: "json_schema",
        json_schema: { name: schemaName, strict: true, schema },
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

export async function callAnthropic(
  apiKey: string,
  model: string,
  systemPrompt: string,
  schema: Record<string, unknown>,
  _schemaName: string,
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
      system: systemPrompt,
      messages: [{ role: "user", content: userPrompt }],
      output_config: {
        format: {
          type: "json_schema",
          schema,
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

export function callAI(
  provider: AIProvider,
  apiKey: string,
  model: string,
  systemPrompt: string,
  schema: Record<string, unknown>,
  schemaName: string,
  userPrompt: string,
): Promise<string> {
  return provider === "anthropic"
    ? callAnthropic(apiKey, model, systemPrompt, schema, schemaName, userPrompt)
    : callOpenAI(apiKey, model, systemPrompt, schema, schemaName, userPrompt);
}

export function handleHTTPError(
  response: RequestUrlResponse,
  provider: string,
): void {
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

export function callAIWithErrorWrapping(
  provider: AIProvider,
  apiKey: string,
  model: string,
  systemPrompt: string,
  schema: Record<string, unknown>,
  schemaName: string,
  userPrompt: string,
  errorPrefix: string,
): Promise<string> {
  return callAI(
    provider,
    apiKey,
    model,
    systemPrompt,
    schema,
    schemaName,
    userPrompt,
  ).catch((error: unknown) => {
    if (error instanceof AIFormFillerError) {
      throw new AIFormFillerError(
        `${errorPrefix}: ${error.message}`,
        error.statusCode,
      );
    }
    throw new AIFormFillerError(
      `${errorPrefix}: Failed to parse AI response. Please try again.`,
    );
  });
}
