import { Modal } from "obsidian";
import type { App } from "obsidian";
import type { HistoryRun } from "../../types";
import type { CommandManager } from "../../core/commands/command-manager";
import type { HistoryStore } from "../../core/history-store";
import { DiffModal } from "./diff-modal";

export class HistoryModal extends Modal {
  private historyStore: HistoryStore;
  private commandManager: CommandManager;

  constructor(
    app: App,
    historyStore: HistoryStore,
    commandManager: CommandManager,
  ) {
    super(app);
    this.historyStore = historyStore;
    this.commandManager = commandManager;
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
    const row = container.createDiv({ cls: "bpm-history-row" });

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
    } else {
      info.createEl("div", {
        cls: "bpm-history-stats",
        text: `${run.deletedFilePaths.length} files deleted`,
      });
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

    const undoBtn = actions.createEl("button", {
      text: "Undo",
      cls: "bpm-btn bpm-btn-warning",
    });
    undoBtn.addEventListener("click", async () => {
      const success = await this.commandManager.undo();
      if (success) {
        this.render();
      }
    });
  }

  onClose(): void {
    this.contentEl.empty();
  }
}
