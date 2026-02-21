import {
  SettingsUIBuilder,
  type SettingsSection,
} from "@real1ty-obsidian-plugins";
import { SecretComponent, Setting } from "obsidian";
import { AI_DEFAULTS } from "../../constants";
import type { BatchPropertiesManipulatorSettingsSchema } from "../../types/settings";
import type { CustomPrompt } from "../../types/settings";
import type BatchPropertiesManipulatorPlugin from "../../main";

export class AISettingsPage implements SettingsSection {
  readonly id = "ai";
  readonly label = "AI";

  private plugin: BatchPropertiesManipulatorPlugin;
  private ui: SettingsUIBuilder<
    typeof BatchPropertiesManipulatorSettingsSchema
  >;

  constructor(
    plugin: BatchPropertiesManipulatorPlugin,
    ui: SettingsUIBuilder<typeof BatchPropertiesManipulatorSettingsSchema>,
  ) {
    this.plugin = plugin;
    this.ui = ui;
  }

  display(containerEl: HTMLElement): void {
    this.addAPISettings(containerEl);
    this.addCustomPromptsSection(containerEl);
  }

  private addAPISettings(containerEl: HTMLElement): void {
    new Setting(containerEl).setName("AI Assistant").setHeading();

    new Setting(containerEl)
      .setName("Enable AI Assistant")
      .setDesc(
        "Show the AI Assistant section in the batch operations modal. Disable to hide it completely.",
      )
      .addToggle((toggle) => {
        toggle.setValue(this.plugin.settingsStore.currentSettings.aiEnabled);
        toggle.onChange(async (value) => {
          await this.plugin.settingsStore.updateProperty("aiEnabled", value);
        });
      });

    new Setting(containerEl)
      .setName("Anthropic API key")
      .setDesc(
        "Select an Anthropic API key from SecretStorage for Claude models. Secrets are stored securely by Obsidian.",
      )
      .addComponent((el) =>
        new SecretComponent(this.plugin.app, el)
          .setValue(
            this.plugin.settingsStore.currentSettings.anthropicApiKeySecretName,
          )
          .onChange(async (value) => {
            await this.plugin.settingsStore.updateProperty(
              "anthropicApiKeySecretName",
              value,
            );
          }),
      );

    new Setting(containerEl)
      .setName("OpenAI API key")
      .setDesc(
        "Select an OpenAI API key from SecretStorage for GPT models. Secrets are stored securely by Obsidian.",
      )
      .addComponent((el) =>
        new SecretComponent(this.plugin.app, el)
          .setValue(
            this.plugin.settingsStore.currentSettings.openaiApiKeySecretName,
          )
          .onChange(async (value) => {
            await this.plugin.settingsStore.updateProperty(
              "openaiApiKeySecretName",
              value,
            );
          }),
      );

    new Setting(containerEl)
      .setName("Model")
      .setDesc(
        "Which AI model to use for form filling. Requires the corresponding API key to be configured.",
      )
      .addDropdown((dropdown) => {
        for (const [value, option] of Object.entries(
          AI_DEFAULTS.MODEL_OPTIONS,
        )) {
          dropdown.addOption(value, option.label);
        }
        const savedModel = this.plugin.settingsStore.currentSettings.aiModel;
        const validModel = AI_DEFAULTS.MODEL_OPTIONS[savedModel]
          ? savedModel
          : AI_DEFAULTS.DEFAULT_MODEL;
        dropdown.setValue(validModel);
        dropdown.onChange(async (value) => {
          await this.plugin.settingsStore.updateProperty("aiModel", value);
        });
      });
  }

  private addCustomPromptsSection(containerEl: HTMLElement): void {
    new Setting(containerEl).setName("Custom Prompts").setHeading();

    const desc = containerEl.createEl("p", {
      cls: "bpm-hint",
      text: 'Define reusable context snippets that get prepended to your AI requests. For example, define what "all-day events" means in your vault so the AI understands your terminology without re-explaining it each time.',
    });
    desc.style.marginBottom = "8px";

    const listEl = containerEl.createDiv({ cls: "bpm-custom-prompt-list" });

    const renderList = () => {
      listEl.empty();
      const prompts = this.plugin.settingsStore.currentSettings.customPrompts;

      for (const prompt of prompts) {
        const item = listEl.createDiv({ cls: "bpm-custom-prompt-item" });

        const info = item.createDiv({ cls: "bpm-custom-prompt-info" });
        info.createDiv({ cls: "bpm-custom-prompt-title", text: prompt.title });
        const preview =
          prompt.content.length > 80
            ? prompt.content.slice(0, 80) + "..."
            : prompt.content;
        info.createDiv({ cls: "bpm-custom-prompt-content", text: preview });

        const actions = item.createDiv({ cls: "bpm-custom-prompt-actions" });

        const editBtn = actions.createEl("button", {
          text: "Edit",
          cls: "bpm-btn",
        });
        editBtn.addEventListener("click", () => {
          renderEditForm(listEl, prompt, renderList);
        });

        const deleteBtn = actions.createEl("button", {
          text: "Delete",
          cls: "bpm-btn bpm-btn-warning",
        });
        deleteBtn.addEventListener("click", async () => {
          const updated = prompts.filter((p) => p.id !== prompt.id);
          await this.plugin.settingsStore.updateProperty(
            "customPrompts",
            updated,
          );
          renderList();
        });
      }

      if (prompts.length === 0) {
        listEl.createEl("p", {
          cls: "bpm-hint",
          text: "No custom prompts defined yet.",
        });
      }
    };

    const renderEditForm = (
      container: HTMLElement,
      existing: CustomPrompt | null,
      onDone: () => void,
    ) => {
      container.empty();

      const form = container.createDiv({ cls: "bpm-custom-prompt-form" });

      form.createEl("label", { text: "Title", cls: "bpm-filter-label" });
      const titleInput = form.createEl("input", {
        type: "text",
        placeholder: "e.g. All-day events",
        cls: "bpm-filter-input",
      });
      titleInput.value = existing?.title ?? "";

      form.createEl("label", { text: "Content", cls: "bpm-filter-label" });
      const contentTextarea = form.createEl("textarea", {
        cls: "bpm-transform-editor",
        placeholder:
          'e.g. All-day events are events with a "date" property and "allDay" property set to true.',
      });
      contentTextarea.rows = 4;
      contentTextarea.value = existing?.content ?? "";

      const btnRow = form.createDiv({ cls: "bpm-row" });

      const saveBtn = btnRow.createEl("button", {
        text: "Save",
        cls: "bpm-btn bpm-btn-cta",
      });
      saveBtn.addEventListener("click", async () => {
        const title = titleInput.value.trim();
        const content = contentTextarea.value.trim();
        if (!title || !content) return;

        const prompts = [
          ...this.plugin.settingsStore.currentSettings.customPrompts,
        ];

        if (existing) {
          const idx = prompts.findIndex((p) => p.id === existing.id);
          if (idx !== -1) {
            prompts[idx] = { ...existing, title, content };
          }
        } else {
          prompts.push({
            id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
            title,
            content,
          });
        }

        await this.plugin.settingsStore.updateProperty(
          "customPrompts",
          prompts,
        );
        onDone();
      });

      const cancelBtn = btnRow.createEl("button", {
        text: "Cancel",
        cls: "bpm-btn",
      });
      cancelBtn.addEventListener("click", () => {
        onDone();
      });
    };

    renderList();

    const addBtn = containerEl.createEl("button", {
      text: "+ Add Prompt",
      cls: "bpm-btn bpm-btn-add bpm-custom-prompt-add",
    });
    addBtn.addEventListener("click", () => {
      renderEditForm(listEl, null, renderList);
    });
  }
}
