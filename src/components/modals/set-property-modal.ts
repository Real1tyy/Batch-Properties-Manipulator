import { Modal } from "obsidian";
import type { App } from "obsidian";
import type { PropertySetAction, ValueType } from "../../types";
import { createDefaultSetAction } from "../../types";
import { VALUE_TYPES } from "../../constants";
import { renderValueWidget } from "../widgets/value-widget-renderer";

export class SetPropertyModal extends Modal {
  private key: string;
  private action: PropertySetAction;
  private onSave: (action: PropertySetAction) => void;
  private valueWidgetEl: HTMLElement | null = null;

  constructor(
    app: App,
    key: string,
    currentAction: PropertySetAction | null,
    onSave: (action: PropertySetAction) => void,
  ) {
    super(app);
    this.key = key;
    this.action = currentAction
      ? structuredClone(currentAction)
      : createDefaultSetAction();
    this.onSave = onSave;
  }

  onOpen(): void {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.addClass("bpm-modal");

    contentEl.createEl("h3", { text: `Set value for "${this.key}"` });

    const typeRow = contentEl.createDiv({ cls: "bpm-row" });
    typeRow.createEl("label", { text: "Type", cls: "bpm-filter-label" });
    const typeSelect = typeRow.createEl("select", { cls: "bpm-type-select" });
    for (const vt of VALUE_TYPES) {
      typeSelect.createEl("option", { text: vt.label, value: vt.value });
    }
    typeSelect.value = this.action.valueType;

    this.valueWidgetEl = contentEl.createDiv({ cls: "bpm-value-cell" });
    this.renderWidget();

    typeSelect.addEventListener("change", () => {
      this.action.valueType = typeSelect.value as ValueType;
      this.renderWidget();
    });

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
    saveBtn.addEventListener("click", () => this.handleSave());

    this.scope.register([], "Enter", (e) => {
      e.preventDefault();
      this.handleSave();
      return false;
    });
  }

  private handleSave(): void {
    this.onSave(this.action);
    this.close();
  }

  private renderWidget(): void {
    if (!this.valueWidgetEl) return;
    renderValueWidget(this.valueWidgetEl, {
      state: this.action,
      onChange: () => {
        /* no-op: SetPropertyModal doesn't debounce snapshots */
      },
    });
  }

  onClose(): void {
    this.contentEl.empty();
  }
}
