import { Modal, Notice, setIcon } from "obsidian";
import type { App } from "obsidian";
import type { BatchPreset } from "../../types/settings";

interface LoadPresetCallbacks {
  onLoad: (preset: BatchPreset) => void;
  onRename: (presetId: string, newName: string) => void;
  onDelete: (presetId: string) => void;
}

export class LoadPresetModal extends Modal {
  private presets: BatchPreset[];
  private callbacks: LoadPresetCallbacks;

  constructor(
    app: App,
    presets: BatchPreset[],
    callbacks: LoadPresetCallbacks,
  ) {
    super(app);
    this.presets = presets;
    this.callbacks = callbacks;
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
      this.renderPresetRow(listEl, preset);
    }
  }

  private renderPresetRow(listEl: HTMLElement, preset: BatchPreset): void {
    const row = listEl.createDiv({ cls: "bpm-preset-row" });

    const nameEl = row.createEl("span", {
      text: preset.name,
      cls: "bpm-preset-name",
    });

    const date = new Date(preset.createdAt);
    row.createEl("span", {
      text: date.toLocaleDateString(),
      cls: "bpm-preset-date",
    });

    const actionsEl = row.createDiv({ cls: "bpm-preset-actions" });

    const loadBtn = actionsEl.createEl("button", {
      cls: "bpm-preset-action-btn",
      attr: { "aria-label": "Load preset" },
    });
    setIcon(loadBtn, "download");
    loadBtn.addEventListener("click", () => {
      this.callbacks.onLoad(preset);
      this.close();
    });

    const renameBtn = actionsEl.createEl("button", {
      cls: "bpm-preset-action-btn",
      attr: { "aria-label": "Rename preset" },
    });
    setIcon(renameBtn, "pencil");
    renameBtn.addEventListener("click", () => {
      this.startInlineRename(row, nameEl, preset);
    });

    const deleteBtn = actionsEl.createEl("button", {
      cls: "bpm-preset-action-btn bpm-preset-action-btn-danger",
      attr: { "aria-label": "Delete preset" },
    });
    setIcon(deleteBtn, "trash-2");
    deleteBtn.addEventListener("click", () => {
      this.callbacks.onDelete(preset.id);
      this.presets = this.presets.filter((p) => p.id !== preset.id);
      this.onOpen();
      new Notice(`Deleted preset "${preset.name}"`);
    });
  }

  private startInlineRename(
    row: HTMLElement,
    nameEl: HTMLElement,
    preset: BatchPreset,
  ): void {
    const currentName = preset.name;
    nameEl.empty();
    nameEl.addClass("bpm-preset-name-editing");

    const input = nameEl.createEl("input", {
      type: "text",
      value: currentName,
      cls: "bpm-preset-rename-input",
    });

    const commitRename = (): void => {
      const newName = input.value.trim();
      if (newName && newName !== currentName) {
        preset.name = newName;
        this.callbacks.onRename(preset.id, newName);
        new Notice(`Renamed preset to "${newName}"`);
      }
      nameEl.removeClass("bpm-preset-name-editing");
      this.onOpen();
    };

    input.addEventListener("blur", commitRename);
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        input.blur();
      } else if (e.key === "Escape") {
        input.removeEventListener("blur", commitRename);
        this.onOpen();
      }
    });

    input.focus();
    input.select();
  }

  onClose(): void {
    this.contentEl.empty();
  }
}
