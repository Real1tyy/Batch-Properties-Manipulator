import {
  buildPropertyMapping,
  sanitizeExpression,
} from "@real1ty-obsidian-plugins";
import type { Frontmatter } from "@real1ty-obsidian-plugins";

export type TransformExpressionResult =
  | { success: true; value: unknown }
  | { success: false; error: string };

export function evaluateTransformExpression(
  expression: string,
  frontmatter: Frontmatter,
): TransformExpressionResult {
  if (!expression.trim()) {
    return { success: false, error: "Transform expression is empty" };
  }

  try {
    const keys = Object.keys(frontmatter);
    const mapping = buildPropertyMapping(keys);
    const sanitized = sanitizeExpression(expression, mapping);
    const params = Array.from(mapping.values());
    const fn = new Function(...params, `"use strict"; return ${sanitized};`);
    const values = keys.map((key) => frontmatter[key]);
    const result: unknown = fn(...values);
    return { success: true, value: result };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return { success: false, error: message };
  }
}
