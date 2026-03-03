import { Modal, Notice } from "obsidian";
import type { App } from "obsidian";
import type { HistoryRun } from "../../types";
import type { HistoryStore } from "../../core/history-store";
import { DiffModal } from "./diff-modal";

export class HistoryModal extends Modal {
  private historyStore: HistoryStore;

  constructor(app: App, historyStore: HistoryStore) {
    super(app);
    this.historyStore = historyStore;
  }

  onOpen(): void {
    this.render();
  }

  private render(): void {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.addClass("bpm-history-modal");

    contentEl.createEl("h2", { text: "Operation History" });

    const runs = this.historyStore.getRuns();

    if (runs.length === 0) {
      contentEl.createEl("p", {
        text: "No operations recorded in this session.",
      });
      return;
    }

    const list = contentEl.createDiv({ cls: "bpm-history-list" });

    for (const run of runs) {
      this.renderRun(list, run);
    }
  }

  private renderRun(container: HTMLElement, run: HistoryRun): void {
    const row = container.createDiv({
      cls: `bpm-history-row${run.undone ? " bpm-history-row-undone" : ""}`,
    });

    const info = row.createDiv({ cls: "bpm-history-info" });

    const timestamp = run.timestamp.toLocaleString();
    const scopeLabel =
      run.scope === "vault" ? "Entire vault" : `Folder: ${run.scopePath}`;

    info.createEl("div", { cls: "bpm-history-timestamp", text: timestamp });
    info.createEl("div", { cls: "bpm-history-scope", text: scopeLabel });

    if (run.type === "properties") {
      info.createEl("div", {
        cls: "bpm-history-stats",
        text: `${run.fileCount} files scanned, ${run.diffs.length} changed`,
      });
    } else if (run.type === "reorder") {
      info.createEl("div", {
        cls: "bpm-history-stats",
        text: `${run.reorderedFileCount} files reordered`,
      });
    } else if (run.type === "contentReplace") {
      info.createEl("div", {
        cls: "bpm-history-stats",
        text: `${run.contentDiffs.length} files modified`,
      });
    } else {
      info.createEl("div", {
        cls: "bpm-history-stats",
        text: `${run.deletedFilePaths.length} files deleted`,
      });
    }

    if (run.undone) {
      info.createEl("div", { cls: "bpm-history-undone-label", text: "Undone" });
    }

    const actions = row.createDiv({ cls: "bpm-history-actions" });

    if (run.type === "properties") {
      const viewBtn = actions.createEl("button", {
        text: "View Diff",
        cls: "bpm-btn",
      });
      viewBtn.addEventListener("click", () => {
        new DiffModal(this.app, run.diffs, `Diff — ${timestamp}`).open();
      });
    }

    if (run.undone) {
      const redoBtn = actions.createEl("button", {
        text: "Redo",
        cls: "bpm-btn bpm-btn-cta",
      });
      redoBtn.addEventListener("click", async () => {
        try {
          await run.macroCommand.execute();
          this.historyStore.markRedone(run.id);
          new Notice("Batch operation redone.");
          this.render();
        } catch {
          new Notice("Redo failed.");
        }
      });
    } else {
      const undoBtn = actions.createEl("button", {
        text: "Undo",
        cls: "bpm-btn bpm-btn-warning",
      });
      undoBtn.addEventListener("click", async () => {
        try {
          if (run.macroCommand.canUndo && !(await run.macroCommand.canUndo())) {
            new Notice("Cannot undo: state has changed.");
            return;
          }
          await run.macroCommand.undo();
          this.historyStore.markUndone(run.id);
          new Notice("Batch operation undone.");
          this.render();
        } catch {
          new Notice("Undo failed.");
        }
      });
    }
  }

  onClose(): void {
    this.contentEl.empty();
  }
}
