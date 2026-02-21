import type { App, TFile } from "obsidian";
import { getUserFrontmatter } from "@real1ty-obsidian-plugins";
import type { CollectOptions } from "./executor";
import { collectAndFilterFiles } from "./executor";

export interface PropertyStat {
  key: string;
  fileCount: number;
  hasSharedValue: boolean;
  sharedValue: unknown;
}

export interface AnalysisResult {
  scopeFileCount: number;
  matchedFileCount: number;
  properties: PropertyStat[];
}

export async function analyzeProperties(
  app: App,
  options: CollectOptions,
): Promise<AnalysisResult> {
  const scopeFiles = await collectAndFilterFiles(app, {
    ...options,
    filter: undefined,
  });
  const matchedFiles = await collectAndFilterFiles(app, options);

  const keyCounts = new Map<string, number>();
  const keyValues = new Map<string, unknown[]>();

  for (const file of matchedFiles) {
    const frontmatter = getUserFrontmatter(app, file);

    for (const [key, value] of Object.entries(frontmatter)) {
      keyCounts.set(key, (keyCounts.get(key) ?? 0) + 1);

      const values = keyValues.get(key);
      if (values) {
        values.push(value);
      } else {
        keyValues.set(key, [value]);
      }
    }
  }

  const properties: PropertyStat[] = [];

  for (const [key, count] of keyCounts.entries()) {
    const values = keyValues.get(key)!;
    const firstSerialized = JSON.stringify(values[0]);
    const hasSharedValue = values.every(
      (v) => JSON.stringify(v) === firstSerialized,
    );

    properties.push({
      key,
      fileCount: count,
      hasSharedValue,
      sharedValue: hasSharedValue ? values[0] : undefined,
    });
  }

  properties.sort((a, b) => b.fileCount - a.fileCount);

  return {
    scopeFileCount: scopeFiles.length,
    matchedFileCount: matchedFiles.length,
    properties,
  };
}

export interface PropertyOrderResult {
  matchedFiles: TFile[];
  propertyOrder: string[];
}

export async function analyzePropertyOrder(
  app: App,
  options: CollectOptions,
): Promise<PropertyOrderResult> {
  const matchedFiles = await collectAndFilterFiles(app, options);
  const seen = new Set<string>();
  const propertyOrder: string[] = [];

  for (const file of matchedFiles) {
    const frontmatter = getUserFrontmatter(app, file);
    for (const key of Object.keys(frontmatter)) {
      if (!seen.has(key)) {
        seen.add(key);
        propertyOrder.push(key);
      }
    }
  }

  return { matchedFiles, propertyOrder };
}
