import type { Frontmatter } from "@real1ty-obsidian-plugins";

export interface TransformResult {
  success: boolean;
  result?: Frontmatter;
  error?: string;
}

export function evaluateTransform(
  userCode: string,
  frontmatter: Frontmatter,
): TransformResult {
  if (!userCode.trim()) {
    return {
      success: true,
      result: structuredClone(frontmatter) as Frontmatter,
    };
  }

  try {
    const fn = new Function("properties", userCode);
    const input = structuredClone(frontmatter) as Frontmatter;
    const output = fn(input) as unknown;

    if (output === null || output === undefined) {
      return {
        success: false,
        error: "Transform must return a properties object, got null/undefined",
      };
    }

    if (typeof output !== "object" || Array.isArray(output)) {
      return {
        success: false,
        error: "Transform must return a plain object (Record<string, unknown>)",
      };
    }

    return { success: true, result: output as Frontmatter };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return { success: false, error: message };
  }
}
