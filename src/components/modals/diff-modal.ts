import { Modal } from "obsidian";
import type { App } from "obsidian";
import { formatChangeForDisplay } from "@real1ty-obsidian-plugins";
import type { FileDiff } from "../../types";
import { PLUGIN_ID } from "../../constants";

const PAGE_SIZE = 50;

export class DiffModal extends Modal {
  private diffs: FileDiff[];
  private title: string;
  private visibleCount = PAGE_SIZE;

  constructor(app: App, diffs: FileDiff[], title = "Changes Preview") {
    super(app);
    this.diffs = diffs;
    this.title = title;
  }

  onOpen(): void {
    this.render();
  }

  private render(): void {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.addClass("bpm-diff-modal");

    contentEl.createEl("h2", { text: this.title });

    const changedFiles = this.diffs
      .filter((d) => d.diff.hasChanges)
      .sort((a, b) => a.filePath.localeCompare(b.filePath));

    const summary = contentEl.createEl("p", { cls: "bpm-summary" });
    summary.setText(`${changedFiles.length} file(s) changed`);

    if (changedFiles.length === 0) {
      contentEl.createEl("p", { text: "No changes to apply!" });
      return;
    }

    const list = contentEl.createDiv({ cls: "bpm-diff-list" });
    const visible = changedFiles.slice(0, this.visibleCount);

    for (const fileDiff of visible) {
      const section = list.createDiv({ cls: "bpm-diff-section" });

      const header = section.createDiv({ cls: "bpm-diff-header" });
      const toggle = header.createSpan({ cls: "bpm-toggle-icon", text: "▶" });
      const filePathSpan = header.createSpan({
        cls: "bpm-file-path",
        text: fileDiff.filePath,
      });

      filePathSpan.addEventListener("mouseenter", (e) => {
        this.app.workspace.trigger("hover-link", {
          event: e,
          source: PLUGIN_ID,
          hoverParent: this.containerEl,
          targetEl: filePathSpan,
          linktext: fileDiff.filePath,
          sourcePath: this.app.workspace.getActiveFile()?.path ?? "",
        });
      });

      const body = section.createDiv({ cls: "bpm-diff-body bpm-hidden" });

      const sortedChanges = [...fileDiff.diff.changes].sort((a, b) =>
        a.key.localeCompare(b.key),
      );
      for (const change of sortedChanges) {
        const line = body.createDiv({
          cls: `bpm-change bpm-change-${change.changeType}`,
        });
        line.setText(formatChangeForDisplay(change));
      }

      header.addEventListener("click", () => {
        const hidden = body.hasClass("bpm-hidden");
        body.toggleClass("bpm-hidden", !hidden);
        toggle.setText(hidden ? "▼" : "▶");
      });
    }

    if (this.visibleCount < changedFiles.length) {
      const remaining = changedFiles.length - this.visibleCount;
      const loadMoreBtn = list.createEl("button", {
        text: `Load more (${remaining} remaining)`,
        cls: "bpm-btn bpm-btn-load-more",
      });
      loadMoreBtn.addEventListener("click", () => {
        this.visibleCount += PAGE_SIZE;
        this.render();
      });
    }
  }

  onClose(): void {
    this.contentEl.empty();
  }
}
