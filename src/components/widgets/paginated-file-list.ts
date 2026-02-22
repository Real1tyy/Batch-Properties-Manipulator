import { Notice } from "obsidian";
import type { App } from "obsidian";

export interface PaginatedFileListOptions {
  app: App;
  container: HTMLElement;
  paths: string[];
  pageSize: number;
  copyable: boolean;
  hoverSourceId: string;
  hoverParent: HTMLElement;
}

export function renderPaginatedFileList(
  options: PaginatedFileListOptions,
): void {
  const {
    app,
    container,
    paths,
    pageSize,
    copyable,
    hoverSourceId,
    hoverParent,
  } = options;
  const listEl = container.createDiv({ cls: "bpm-file-list" });
  let visibleCount = Math.min(pageSize, paths.length);

  const renderItems = () => {
    listEl.empty();
    const visible = paths.slice(0, visibleCount);
    for (const path of visible) {
      const item = listEl.createDiv({
        cls: `bpm-file-list-item${copyable ? " bpm-copyable" : ""}`,
        text: path,
      });
      if (copyable) {
        item.addEventListener("click", () => void copyToClipboard(path));
      }
      item.addEventListener("mouseenter", (e) => {
        app.workspace.trigger("hover-link", {
          event: e,
          source: hoverSourceId,
          hoverParent,
          targetEl: item,
          linktext: path,
          sourcePath: app.workspace.getActiveFile()?.path ?? "",
        });
      });
    }

    if (visibleCount < paths.length) {
      const remaining = paths.length - visibleCount;
      const loadMoreBtn = listEl.createEl("button", {
        text: `Load more (${remaining} remaining)`,
        cls: "bpm-btn bpm-btn-load-more",
      });
      loadMoreBtn.addEventListener("click", () => {
        visibleCount = Math.min(visibleCount + pageSize, paths.length);
        renderItems();
      });
    }
  };

  renderItems();
}

export async function copyToClipboard(text: string): Promise<void> {
  await navigator.clipboard.writeText(text);
  new Notice(`Copied: ${text.length > 40 ? text.slice(0, 40) + "…" : text}`);
}
