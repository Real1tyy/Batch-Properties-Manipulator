import { Modal } from "obsidian";
import type { App } from "obsidian";
import { formatChangeForDisplay } from "@real1ty-obsidian-plugins";
import type { FileDiff } from "../../types";

export class DiffModal extends Modal {
  private diffs: FileDiff[];
  private title: string;

  constructor(app: App, diffs: FileDiff[], title = "Changes Preview") {
    super(app);
    this.diffs = diffs;
    this.title = title;
  }

  onOpen(): void {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.addClass("bpm-diff-modal");

    contentEl.createEl("h2", { text: this.title });

    const changedFiles = this.diffs.filter((d) => d.diff.hasChanges);

    const summary = contentEl.createEl("p", { cls: "bpm-summary" });
    summary.setText(`${changedFiles.length} file(s) changed`);

    if (changedFiles.length === 0) {
      contentEl.createEl("p", { text: "No changes to apply!" });
      return;
    }

    const list = contentEl.createDiv({ cls: "bpm-diff-list" });

    for (const fileDiff of changedFiles) {
      const section = list.createDiv({ cls: "bpm-diff-section" });

      const header = section.createDiv({ cls: "bpm-diff-header" });
      const toggle = header.createSpan({ cls: "bpm-toggle-icon", text: "▼" });
      header.createSpan({ cls: "bpm-file-path", text: fileDiff.filePath });

      const body = section.createDiv({ cls: "bpm-diff-body" });

      for (const change of fileDiff.diff.changes) {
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
  }

  onClose(): void {
    this.contentEl.empty();
  }
}
