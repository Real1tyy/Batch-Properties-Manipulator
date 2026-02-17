import { Modal, Notice } from "obsidian";
import type { App } from "obsidian";
import { parseFrontmatterValue } from "@real1ty-obsidian-plugins";
import type { Operation, OperationScope } from "../../types";
import type { CommandManager } from "../../core/commands/command-manager";
import type { HistoryStore } from "../../core/history-store";
import { executeOperations } from "../../core/executor";
import { DiffModal } from "./diff-modal";

export class BatchOperationModal extends Modal {
  private folderPath: string;
  private commandManager: CommandManager;
  private historyStore: HistoryStore;

  private deleteKeys: string[] = [""];
  private setPairs: Array<{ key: string; value: string }> = [
    { key: "", value: "" },
  ];
  private transformCode = "";
  private operationScope: OperationScope = "folder";
  private includeSubfolders = true;

  constructor(
    app: App,
    folderPath: string,
    commandManager: CommandManager,
    historyStore: HistoryStore,
  ) {
    super(app);
    this.folderPath = folderPath;
    this.commandManager = commandManager;
    this.historyStore = historyStore;
  }

  onOpen(): void {
    this.render();
  }

  private render(): void {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.addClass("bpm-modal");

    contentEl.createEl("h2", { text: "Batch Edit Properties" });

    this.renderDeleteSection(contentEl);
    this.renderSetSection(contentEl);
    this.renderTransformSection(contentEl);
    this.renderScopeSection(contentEl);
    this.renderActions(contentEl);
  }

  private renderCollapsibleSection(
    container: HTMLElement,
    label: string,
    renderBody: (body: HTMLElement) => void,
  ): HTMLElement {
    const section = container.createDiv({ cls: "bpm-section" });
    const header = section.createDiv({ cls: "bpm-section-header" });
    const toggle = header.createSpan({ cls: "bpm-toggle-icon", text: "▼" });
    header.createSpan({ text: label });

    const body = section.createDiv({ cls: "bpm-section-body" });
    renderBody(body);

    header.addEventListener("click", () => {
      const hidden = body.hasClass("bpm-hidden");
      body.toggleClass("bpm-hidden", !hidden);
      toggle.setText(hidden ? "▼" : "▶");
    });

    return section;
  }

  private renderDeleteSection(container: HTMLElement): void {
    this.renderCollapsibleSection(container, "Delete Properties", (body) => {
      const listEl = body.createDiv({ cls: "bpm-key-list" });

      const render = () => {
        listEl.empty();
        this.deleteKeys.forEach((key, index) => {
          const row = listEl.createDiv({ cls: "bpm-row" });
          const input = row.createEl("input", {
            type: "text",
            placeholder: "property name",
          });
          input.value = key;
          input.addEventListener("input", () => {
            this.deleteKeys[index] = input.value;
          });

          const removeBtn = row.createEl("button", {
            text: "✕",
            cls: "bpm-btn-icon",
          });
          removeBtn.addEventListener("click", () => {
            this.deleteKeys.splice(index, 1);
            render();
          });
        });
      };

      render();

      const addBtn = body.createEl("button", {
        text: "+ Add property",
        cls: "bpm-btn bpm-btn-add",
      });
      addBtn.addEventListener("click", () => {
        this.deleteKeys.push("");
        render();
      });
    });
  }

  private renderSetSection(container: HTMLElement): void {
    this.renderCollapsibleSection(container, "Set / Add Properties", (body) => {
      const listEl = body.createDiv({ cls: "bpm-key-list" });

      const render = () => {
        listEl.empty();
        this.setPairs.forEach((pair, index) => {
          const row = listEl.createDiv({ cls: "bpm-row" });

          const keyInput = row.createEl("input", {
            type: "text",
            placeholder: "key",
          });
          keyInput.value = pair.key;
          keyInput.addEventListener("input", () => {
            this.setPairs[index].key = keyInput.value;
          });

          row.createSpan({ text: "=", cls: "bpm-separator" });

          const valInput = row.createEl("input", {
            type: "text",
            placeholder: "value",
          });
          valInput.value = pair.value;
          valInput.addEventListener("input", () => {
            this.setPairs[index].value = valInput.value;
          });

          const removeBtn = row.createEl("button", {
            text: "✕",
            cls: "bpm-btn-icon",
          });
          removeBtn.addEventListener("click", () => {
            this.setPairs.splice(index, 1);
            render();
          });
        });
      };

      render();

      const addBtn = body.createEl("button", {
        text: "+ Add pair",
        cls: "bpm-btn bpm-btn-add",
      });
      addBtn.addEventListener("click", () => {
        this.setPairs.push({ key: "", value: "" });
        render();
      });
    });
  }

  private renderTransformSection(container: HTMLElement): void {
    this.renderCollapsibleSection(
      container,
      "Transform (JavaScript)",
      (body) => {
        body.createEl("p", {
          cls: "bpm-hint",
          text: 'Write a JS function body. Receives `properties` (object), must return the modified object. Example: if (properties.status === "draft") { properties.status = "published"; } return properties;',
        });

        const textarea = body.createEl("textarea", {
          cls: "bpm-transform-editor",
        });
        textarea.placeholder = "return properties;";
        textarea.value = this.transformCode;
        textarea.rows = 8;
        textarea.addEventListener("input", () => {
          this.transformCode = textarea.value;
        });
      },
    );
  }

  private renderScopeSection(container: HTMLElement): void {
    this.renderCollapsibleSection(container, "Scope", (body) => {
      const scopeRow = body.createDiv({ cls: "bpm-row" });
      scopeRow.createEl("label", { text: "Scope: " });

      const select = scopeRow.createEl("select", { cls: "bpm-select" });
      const folderOpt = select.createEl("option", {
        text: "This folder",
        value: "folder",
      });
      const vaultOpt = select.createEl("option", {
        text: "Entire vault",
        value: "vault",
      });

      if (this.operationScope === "folder") {
        folderOpt.selected = true;
      } else {
        vaultOpt.selected = true;
      }

      const subfolderRow = body.createDiv({ cls: "bpm-row" });
      subfolderRow.createEl("label", { text: "Include subfolders" });
      const checkbox = subfolderRow.createEl("input", { type: "checkbox" });
      checkbox.checked = this.includeSubfolders;

      subfolderRow.style.display =
        this.operationScope === "folder" ? "" : "none";

      select.addEventListener("change", () => {
        this.operationScope = select.value as OperationScope;
        subfolderRow.style.display =
          this.operationScope === "folder" ? "" : "none";
      });

      checkbox.addEventListener("change", () => {
        this.includeSubfolders = checkbox.checked;
      });
    });
  }

  private renderActions(container: HTMLElement): void {
    const actionsEl = container.createDiv({ cls: "bpm-actions" });

    const previewBtn = actionsEl.createEl("button", {
      text: "Preview",
      cls: "bpm-btn",
    });
    previewBtn.addEventListener("click", () => void this.runPreview());

    const applyBtn = actionsEl.createEl("button", {
      text: "Apply",
      cls: "bpm-btn bpm-btn-cta",
    });
    applyBtn.addEventListener("click", () => void this.runApply());
  }

  private buildOperations(): Operation[] {
    const ops: Operation[] = [];

    for (const key of this.deleteKeys) {
      const trimmed = key.trim();
      if (trimmed) {
        ops.push({ type: "delete", key: trimmed });
      }
    }

    for (const pair of this.setPairs) {
      const trimmedKey = pair.key.trim();
      if (trimmedKey) {
        ops.push({
          type: "set",
          key: trimmedKey,
          value: parseFrontmatterValue(pair.value),
        });
      }
    }

    if (this.transformCode.trim()) {
      ops.push({ type: "transform", code: this.transformCode });
    }

    return ops;
  }

  private async runPreview(): Promise<void> {
    const operations = this.buildOperations();

    if (operations.length === 0) {
      new Notice("No operations defined.");
      return;
    }

    try {
      const result = await executeOperations(this.app, {
        scope: this.operationScope,
        scopePath: this.folderPath,
        includeSubfolders: this.includeSubfolders,
        operations,
      });

      new DiffModal(this.app, result.diffs, "Preview Changes").open();

      if (result.errors.length > 0) {
        new Notice(
          `${result.errors.length} file(s) had errors during preview.`,
        );
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      new Notice(`Preview failed: ${message}`);
    }
  }

  private async runApply(): Promise<void> {
    const operations = this.buildOperations();

    if (operations.length === 0) {
      new Notice("No operations defined.");
      return;
    }

    try {
      const result = await executeOperations(this.app, {
        scope: this.operationScope,
        scopePath: this.folderPath,
        includeSubfolders: this.includeSubfolders,
        operations,
      });

      if (result.macroCommand.isEmpty()) {
        new Notice("No changes to apply.");
        return;
      }

      await this.commandManager.executeCommand(result.macroCommand);

      const runId = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
      this.historyStore.add({
        id: runId,
        timestamp: new Date(),
        scope: this.operationScope,
        scopePath: this.folderPath,
        includeSubfolders: this.includeSubfolders,
        fileCount: result.fileCount,
        diffs: result.diffs,
        macroCommand: result.macroCommand,
      });

      this.close();
      new DiffModal(this.app, result.diffs, "Applied Changes").open();
      new Notice(`Applied changes to ${result.diffs.length} file(s).`);

      if (result.errors.length > 0) {
        new Notice(
          `${result.errors.length} file(s) had errors and were skipped.`,
        );
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      new Notice(`Apply failed: ${message}`);
    }
  }

  onClose(): void {
    this.contentEl.empty();
  }
}
