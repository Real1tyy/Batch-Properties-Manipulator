import type { App } from "obsidian";
import type { AnalysisResult } from "../property-analyzer";

export function buildDirectoryTree(app: App): string {
  const files = app.vault.getMarkdownFiles();
  const folderPaths = new Set<string>();

  for (const file of files) {
    const lastSlash = file.path.lastIndexOf("/");
    if (lastSlash > 0) {
      const folder = file.path.substring(0, lastSlash);
      folderPaths.add(folder);
      // Add parent folders too
      let parent = folder;
      while (parent.includes("/")) {
        parent = parent.substring(0, parent.lastIndexOf("/"));
        folderPaths.add(parent);
      }
    }
  }

  const sorted = Array.from(folderPaths).sort();

  if (sorted.length === 0) {
    return "The vault has no subdirectories — all files are at the root level.\n\nFlat path list:\n(none)";
  }

  // Build indented tree
  const treeLines: string[] = [];
  for (const path of sorted) {
    const depth = path.split("/").length - 1;
    const name = path.substring(path.lastIndexOf("/") + 1);
    treeLines.push(`${"  ".repeat(depth)}${name}/`);
  }

  // Flat list for exact matching
  const flatList = sorted.join("\n");

  return `Directory tree:\n${treeLines.join("\n")}\n\nFlat path list (use these exact paths):\n${flatList}`;
}

export function formatPropertyAnalysis(analysis: AnalysisResult): string {
  if (analysis.properties.length === 0) {
    return `${analysis.matchedFileCount} files in scope. No frontmatter properties found.`;
  }

  const lines: string[] = [
    `${analysis.matchedFileCount} files in scope, ${analysis.properties.length} unique properties:`,
    "",
  ];

  for (const stat of analysis.properties) {
    let valueInfo: string;
    if (stat.hasSharedValue) {
      const display =
        stat.sharedValue === null || stat.sharedValue === undefined
          ? "null"
          : typeof stat.sharedValue === "object"
            ? JSON.stringify(stat.sharedValue)
            : String(stat.sharedValue);
      valueInfo = `all = ${display}`;
    } else {
      valueInfo = "varies";
    }
    lines.push(`- "${stat.key}" (${stat.fileCount} files, ${valueInfo})`);
  }

  return lines.join("\n");
}

export function enrichPrompt(
  userPrompt: string,
  customPrompts?: Array<{ title: string; content: string }>,
): string {
  if (!customPrompts || customPrompts.length === 0) return userPrompt;
  const contextBlock = customPrompts
    .map((p) => `### ${p.title}\n${p.content}`)
    .join("\n\n");
  return `## Custom Context\n${contextBlock}\n\n---\nUser request: ${userPrompt}`;
}
