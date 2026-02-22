import { Modal } from "obsidian";
import type { App } from "obsidian";

export class TransformPropertyModal extends Modal {
  private key: string;
  private currentExpression: string;
  private onSave: (expression: string) => void;

  constructor(
    app: App,
    key: string,
    currentExpression: string | null,
    onSave: (expression: string) => void,
  ) {
    super(app);
    this.key = key;
    this.currentExpression = currentExpression ?? "";
    this.onSave = onSave;
  }

  onOpen(): void {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.addClass("bpm-modal");

    contentEl.createEl("h3", { text: `Transform "${this.key}"` });

    contentEl.createEl("p", {
      cls: "bpm-hint",
      text: "Write an expression that evaluates to the new value. All frontmatter properties are available as variables.",
    });

    const textarea = contentEl.createEl("textarea", {
      cls: "bpm-transform-editor",
    });
    textarea.placeholder = "readCount + listenCount";
    textarea.value = this.currentExpression;
    textarea.rows = 3;

    const buttonRow = contentEl.createDiv({ cls: "bpm-actions" });

    const cancelBtn = buttonRow.createEl("button", {
      text: "Cancel",
      cls: "bpm-btn",
    });
    cancelBtn.addEventListener("click", () => this.close());

    const saveBtn = buttonRow.createEl("button", {
      text: "Save",
      cls: "bpm-btn bpm-btn-cta",
    });
    saveBtn.addEventListener("click", () => this.handleSave(textarea));

    this.scope.register([], "Enter", (e) => {
      e.preventDefault();
      this.handleSave(textarea);
      return false;
    });
  }

  private handleSave(textarea: HTMLTextAreaElement): void {
    const expression = textarea.value.trim();
    if (expression) {
      this.onSave(expression);
    }
    this.close();
  }

  onClose(): void {
    this.contentEl.empty();
  }
}
