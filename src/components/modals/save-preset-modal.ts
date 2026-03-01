import { Modal, Notice } from "obsidian";
import type { App } from "obsidian";
import type { BatchPreset } from "../../types/settings";

export class SavePresetModal extends Modal {
  private existingPresets: BatchPreset[];
  private onSave: (name: string, overridePresetId: string | null) => void;
  private nameInput!: HTMLInputElement;
  private overrideSelect!: HTMLSelectElement;

  constructor(
    app: App,
    existingPresets: BatchPreset[],
    onSave: (name: string, overridePresetId: string | null) => void,
  ) {
    super(app);
    this.existingPresets = existingPresets;
    this.onSave = onSave;
  }

  onOpen(): void {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.addClass("bpm-modal");

    contentEl.createEl("h3", { text: "Save as preset" });

    const overrideContainer = contentEl.createDiv({ cls: "bpm-row" });
    overrideContainer.createEl("label", {
      text: "Save to",
      cls: "bpm-filter-label",
    });
    this.overrideSelect = overrideContainer.createEl("select", {
      cls: "bpm-type-select",
    });

    this.overrideSelect.createEl("option", {
      value: "",
      text: "Create new preset",
    });
    for (const preset of this.existingPresets) {
      this.overrideSelect.createEl("option", {
        value: preset.id,
        text: `Override: ${preset.name}`,
      });
    }

    this.overrideSelect.addEventListener("change", () => {
      const selectedId = this.overrideSelect.value;
      if (selectedId) {
        const preset = this.existingPresets.find((p) => p.id === selectedId);
        if (preset) {
          this.nameInput.value = preset.name;
        }
      }
    });

    const inputContainer = contentEl.createDiv({ cls: "bpm-row" });
    inputContainer.createEl("label", {
      text: "Preset name",
      cls: "bpm-filter-label",
    });
    this.nameInput = inputContainer.createEl("input", {
      type: "text",
      placeholder: "e.g., Blog posts cleanup, Weekly review",
      cls: "bpm-input",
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

    this.nameInput.focus();
  }

  private handleSave(): void {
    const name = this.nameInput.value.trim();
    if (!name) {
      new Notice("Please enter a preset name");
      return;
    }

    const overridePresetId = this.overrideSelect.value || null;
    this.onSave(name, overridePresetId);
    this.close();
  }

  onClose(): void {
    this.contentEl.empty();
  }
}
