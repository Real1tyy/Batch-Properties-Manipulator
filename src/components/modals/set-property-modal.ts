import { Modal } from "obsidian";
import type { App } from "obsidian";
import type { PropertySetAction } from "../../types/operations";
import type { ValueType, ListMode } from "../../types";
import { VALUE_TYPES } from "../../constants";

function createDefaultSetAction(): PropertySetAction {
  return {
    type: "set",
    valueType: "string",
    stringValue: "",
    numberValue: "",
    booleanValue: false,
    listValues: [""],
    listMode: "replace",
    objectValue: "",
  };
}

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
    this.renderValueWidget();

    typeSelect.addEventListener("change", () => {
      this.action.valueType = typeSelect.value as ValueType;
      this.renderValueWidget();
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

  private renderValueWidget(): void {
    if (!this.valueWidgetEl) return;
    this.valueWidgetEl.empty();

    switch (this.action.valueType) {
      case "string": {
        const input = this.valueWidgetEl.createEl("input", {
          type: "text",
          placeholder: "value",
        });
        input.value = this.action.stringValue;
        input.addEventListener("input", () => {
          this.action.stringValue = input.value;
        });
        break;
      }
      case "number": {
        const input = this.valueWidgetEl.createEl("input", {
          type: "number",
          placeholder: "0",
        });
        input.value = this.action.numberValue;
        input.addEventListener("input", () => {
          this.action.numberValue = input.value;
        });
        break;
      }
      case "boolean": {
        const wrapper = this.valueWidgetEl.createDiv({
          cls: "bpm-checkbox-wrapper",
        });
        const checkbox = wrapper.createEl("input", { type: "checkbox" });
        checkbox.checked = this.action.booleanValue;
        wrapper.createEl("label", {
          text: this.action.booleanValue ? "true" : "false",
        });
        checkbox.addEventListener("change", () => {
          this.action.booleanValue = checkbox.checked;
          wrapper
            .querySelector("label")!
            .setText(checkbox.checked ? "true" : "false");
        });
        break;
      }
      case "list": {
        const modeRow = this.valueWidgetEl.createDiv({
          cls: "bpm-row bpm-list-mode",
        });
        modeRow.createEl("label", { text: "Mode:" });
        const modeSelect = modeRow.createEl("select", { cls: "bpm-select" });
        modeSelect.createEl("option", { text: "Replace", value: "replace" });
        modeSelect.createEl("option", { text: "Append", value: "append" });
        modeSelect.value = this.action.listMode;
        modeSelect.addEventListener("change", () => {
          this.action.listMode = modeSelect.value as ListMode;
        });

        const listEditor = this.valueWidgetEl.createDiv({
          cls: "bpm-list-editor",
        });

        const renderList = () => {
          listEditor.empty();
          this.action.listValues.forEach((val, vi) => {
            const itemRow = listEditor.createDiv({ cls: "bpm-list-item" });
            const itemInput = itemRow.createEl("input", {
              type: "text",
              placeholder: "list item",
            });
            itemInput.value = val;
            itemInput.addEventListener("input", () => {
              this.action.listValues[vi] = itemInput.value;
            });
            const removeItemBtn = itemRow.createEl("button", {
              text: "✕",
              cls: "bpm-btn-icon",
            });
            removeItemBtn.addEventListener("click", () => {
              this.action.listValues.splice(vi, 1);
              if (this.action.listValues.length === 0)
                this.action.listValues.push("");
              renderList();
            });
          });
          const addItemBtn = listEditor.createEl("button", {
            text: "+ Add item",
            cls: "bpm-btn bpm-btn-add",
          });
          addItemBtn.addEventListener("click", () => {
            this.action.listValues.push("");
            renderList();
          });
        };

        renderList();
        break;
      }
      case "date": {
        const input = this.valueWidgetEl.createEl("input", { type: "date" });
        input.value = this.action.stringValue;
        input.addEventListener("input", () => {
          this.action.stringValue = input.value;
        });
        break;
      }
      case "datetime": {
        const input = this.valueWidgetEl.createEl("input", {
          type: "datetime-local",
        });
        input.value = this.action.stringValue;
        input.addEventListener("input", () => {
          this.action.stringValue = input.value;
        });
        break;
      }
      case "object": {
        const textarea = this.valueWidgetEl.createEl("textarea", {
          cls: "bpm-object-editor",
          placeholder: '{ "key": "value" }',
        });
        textarea.value = this.action.objectValue;
        textarea.rows = 4;
        textarea.addEventListener("input", () => {
          this.action.objectValue = textarea.value;
        });
        break;
      }
    }
  }

  onClose(): void {
    this.contentEl.empty();
  }
}
