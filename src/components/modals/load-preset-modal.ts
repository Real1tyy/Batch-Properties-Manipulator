import { Modal, Notice } from "obsidian";
import type { App } from "obsidian";
import type { BatchPreset } from "../../types/settings";

export class LoadPresetModal extends Modal {
  private presets: BatchPreset[];
  private onLoad: (preset: BatchPreset) => void;
  private onDelete: (presetId: string) => void;

  constructor(
    app: App,
    presets: BatchPreset[],
    onLoad: (preset: BatchPreset) => void,
    onDelete: (presetId: string) => void,
  ) {
    super(app);
    this.presets = presets;
    this.onLoad = onLoad;
    this.onDelete = onDelete;
  }

  onOpen(): void {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.addClass("bpm-modal");

    contentEl.createEl("h3", { text: "Load preset" });

    if (this.presets.length === 0) {
      contentEl.createEl("p", {
        text: "No presets saved for this mode yet.",
        cls: "bpm-hint",
      });
      return;
    }

    const listEl = contentEl.createDiv({ cls: "bpm-preset-list" });

    for (const preset of this.presets) {
      const row = listEl.createDiv({ cls: "bpm-preset-row" });

      const infoEl = row.createDiv({ cls: "bpm-preset-info" });
      infoEl.createEl("span", { text: preset.name, cls: "bpm-preset-name" });

      const date = new Date(preset.createdAt);
      infoEl.createEl("span", {
        text: date.toLocaleDateString(),
        cls: "bpm-preset-date",
      });

      const actionsEl = row.createDiv({ cls: "bpm-preset-actions" });

      const loadBtn = actionsEl.createEl("button", {
        text: "Load",
        cls: "bpm-btn bpm-btn-cta",
      });
      loadBtn.addEventListener("click", () => {
        this.onLoad(preset);
        this.close();
      });

      const deleteBtn = actionsEl.createEl("button", {
        text: "✕",
        cls: "bpm-btn bpm-btn-icon",
        attr: { title: "Delete preset" },
      });
      deleteBtn.addEventListener("click", () => {
        this.onDelete(preset.id);
        this.presets = this.presets.filter((p) => p.id !== preset.id);
        this.onOpen();
        new Notice(`Deleted preset "${preset.name}"`);
      });
    }
  }

  onClose(): void {
    this.contentEl.empty();
  }
}
