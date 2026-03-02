import type { App, TFile } from "obsidian";
import {
  extractDisplayName,
  getUserFrontmatter,
} from "@real1ty-obsidian-plugins";
import type { CollectOptions } from "./executor";
import { collectAndFilterFiles } from "./executor";

export interface ValueDistributionEntry {
  value: unknown;
  count: number;
}

export interface PropertyStat {
  key: string;
  fileCount: number;
  hasSharedValue: boolean;
  sharedValue: unknown;
  valueDistribution?: ValueDistributionEntry[];
}

export function formatPropertyValue(value: unknown): string {
  if (value === null || value === undefined) return "(null)";
  if (typeof value === "object") {
    if (Array.isArray(value)) {
      return value.map((v) => formatPropertyValue(v)).join(", ");
    }
    return JSON.stringify(value);
  }
  const str = String(value);
  if (str.startsWith("[[") && str.endsWith("]]")) {
    return extractDisplayName(str);
  }
  return str;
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

    let valueDistribution: ValueDistributionEntry[] | undefined;
    if (!hasSharedValue) {
      const freqMap = new Map<string, { value: unknown; count: number }>();
      for (const v of values) {
        const serialized = JSON.stringify(v);
        const existing = freqMap.get(serialized);
        if (existing) {
          existing.count++;
        } else {
          freqMap.set(serialized, { value: v, count: 1 });
        }
      }
      valueDistribution = Array.from(freqMap.values()).sort(
        (a, b) => b.count - a.count,
      );
    }

    properties.push({
      key,
      fileCount: count,
      hasSharedValue,
      sharedValue: hasSharedValue ? values[0] : undefined,
      valueDistribution,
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
