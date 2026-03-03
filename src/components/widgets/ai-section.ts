import { Platform } from "obsidian";
import type { App } from "obsidian";
import type { SettingsStore } from "../../core/settings-store";
import type { ModalMode } from "../../types";
import type {
  FormFillerResult,
  ScopeResult,
  ContentReplaceResult,
  AIFillProgress,
} from "../../core/ai";
import {
  fillFormWithAI,
  fillScopeWithAI,
  fillContentWithAI,
  AIFormFillerError,
} from "../../core/ai";
import { AI_DEFAULTS } from "../../constants";
import type { AIProvider } from "../../constants";
import { renderCollapsibleSection } from "./collapsible-section";

export type AIResultType = "scope" | "form" | "contentReplace";

export interface AISectionOptions {
  app: App;
  container: HTMLElement;
  settingsStore: SettingsStore;
  aiPromptText: string;
  selectedPromptIds: Set<string>;
  mode: ModalMode;
  folderPath: string;
  includeSubfolders: boolean;
  collapsedSections: Map<string, boolean>;
  onPromptTextChange: (text: string) => void;
  onSelectedPromptsChange: () => void;
  onResult: (
    result: FormFillerResult | ScopeResult | ContentReplaceResult,
    resultType: AIResultType,
  ) => void;
  debouncedSnapshot: () => void;
}

function resolveAIModel(
  settingsStore: SettingsStore,
): { model: string; provider: AIProvider; label: string } | null {
  const settings = settingsStore.currentSettings;
  const selectedModel = AI_DEFAULTS.MODEL_OPTIONS[settings.aiModel]
    ? settings.aiModel
    : AI_DEFAULTS.DEFAULT_MODEL;
  const modelOption = AI_DEFAULTS.MODEL_OPTIONS[selectedModel];
  if (!modelOption) return null;
  return {
    model: selectedModel,
    provider: modelOption.provider as AIProvider,
    label: modelOption.label,
  };
}

function resolveAIApiKey(
  settingsStore: SettingsStore,
): { apiKey: string; model: string; provider: AIProvider } | null {
  const modelInfo = resolveAIModel(settingsStore);
  if (!modelInfo) return null;

  const settings = settingsStore.currentSettings;
  const secretName =
    modelInfo.provider === "anthropic"
      ? settings.anthropicApiKeySecretName
      : settings.openaiApiKeySecretName;

  if (!secretName) return null;

  const apiKey = settingsStore.getSecret(secretName);
  if (!apiKey) return null;

  return { apiKey, model: modelInfo.model, provider: modelInfo.provider };
}

function isScopeOnlyMode(mode: ModalMode): boolean {
  return mode === "deleteFiles" || mode === "orderProperties";
}

export function renderAISection(options: AISectionOptions): void {
  const { container, settingsStore, collapsedSections } = options;

  if (!settingsStore.currentSettings.aiEnabled) return;

  const modelInfo = resolveAIModel(settingsStore);
  if (!modelInfo) return;

  renderCollapsibleSection(
    container,
    "AI Assistant",
    collapsedSections,
    (body) => {
      const resolved = resolveAIApiKey(settingsStore);
      if (!resolved) {
        body.addClass("bpm-ai-section");
        const providerName =
          modelInfo.provider === "anthropic" ? "Anthropic" : "OpenAI";
        body.createEl("p", {
          cls: "bpm-hint",
          text: `Selected model: ${modelInfo.label}. Configure your ${providerName} API key in Settings → Notes Manipulator → AI Assistant to enable this feature.`,
        });
        return;
      }
      renderAISectionBody(body, resolved, options);
    },
  );
}

function getPlaceholder(mode: ModalMode): string {
  if (isScopeOnlyMode(mode)) {
    return 'e.g. "All files in Projects/ that have status: draft"';
  }
  if (mode === "editContent") {
    return 'e.g. "Replace all TODO markers with DONE in my project notes"';
  }
  return 'e.g. "Set status to published for all files in Projects/ that have draft: true"';
}

function getButtonLabel(mode: ModalMode): string {
  if (isScopeOnlyMode(mode)) return "Fill Filters";
  if (mode === "editContent") return "Fill Replacements";
  return "Fill Form";
}

function getSuccessMessage(mode: ModalMode): string {
  if (isScopeOnlyMode(mode))
    return "Filters filled successfully. Review the scope and filters below.";
  if (mode === "editContent")
    return "Replacements filled successfully. Review the fields below.";
  return "Form filled successfully. Review the fields below.";
}

function renderAISectionBody(
  body: HTMLElement,
  resolved: { apiKey: string; model: string; provider: AIProvider },
  options: AISectionOptions,
): void {
  const {
    app,
    settingsStore,
    aiPromptText,
    selectedPromptIds,
    mode,
    folderPath,
    includeSubfolders,
    onPromptTextChange,
    onSelectedPromptsChange,
    onResult,
    debouncedSnapshot,
  } = options;

  body.addClass("bpm-ai-section");

  const hintRow = body.createDiv({ cls: "bpm-ai-header" });
  hintRow.createSpan({
    text: `${Platform.isMacOS ? "⌘" : "Ctrl"}+Enter to fill`,
    cls: "bpm-hint",
  });

  const customPrompts = settingsStore.currentSettings.customPrompts;
  if (customPrompts.length > 0) {
    const chipsRow = body.createDiv({ cls: "bpm-prompt-chips" });
    for (const prompt of customPrompts) {
      const chip = chipsRow.createEl("button", {
        text: prompt.title,
        cls: `bpm-prompt-chip${selectedPromptIds.has(prompt.id) ? " bpm-prompt-chip-active" : ""}`,
      });
      chip.addEventListener("click", () => {
        if (selectedPromptIds.has(prompt.id)) {
          selectedPromptIds.delete(prompt.id);
          chip.removeClass("bpm-prompt-chip-active");
        } else {
          selectedPromptIds.add(prompt.id);
          chip.addClass("bpm-prompt-chip-active");
        }
        onSelectedPromptsChange();
        debouncedSnapshot();
      });
    }
  }

  const inputRow = body.createDiv({ cls: "bpm-ai-input-row" });

  const textarea = inputRow.createEl("textarea", {
    cls: "bpm-ai-textarea",
    placeholder: getPlaceholder(mode),
  });
  textarea.rows = 2;
  textarea.value = aiPromptText;
  textarea.addEventListener("input", () => {
    onPromptTextChange(textarea.value);
    debouncedSnapshot();
  });

  const fillBtn = inputRow.createEl("button", {
    text: getButtonLabel(mode),
    cls: "bpm-btn bpm-btn-cta bpm-ai-fill-btn",
  });

  const statusEl = body.createDiv({ cls: "bpm-ai-status bpm-hidden" });

  const runAIFill = async () => {
    const currentPrompt = textarea.value;
    if (!currentPrompt.trim()) {
      statusEl.removeClass("bpm-hidden");
      statusEl.className = "bpm-ai-status bpm-ai-status-error";
      statusEl.setText("Please enter a description.");
      return;
    }

    fillBtn.disabled = true;
    textarea.disabled = true;
    statusEl.removeClass("bpm-hidden");
    statusEl.className = "bpm-ai-status bpm-ai-status-loading";
    statusEl.setText("Identifying target directory...");

    const onProgress = (progress: AIFillProgress) => {
      statusEl.setText(progress.message);
    };

    try {
      const selectedPrompts = settingsStore.currentSettings.customPrompts
        .filter((p) => selectedPromptIds.has(p.id))
        .map((p) => ({ title: p.title, content: p.content }));

      const aiOptions = {
        app,
        apiKey: resolved.apiKey,
        model: resolved.model,
        provider: resolved.provider,
        userPrompt: currentPrompt,
        currentFolderPath: folderPath,
        currentIncludeSubfolders: includeSubfolders,
        onProgress,
        customPrompts: selectedPrompts.length > 0 ? selectedPrompts : undefined,
      };

      if (isScopeOnlyMode(mode)) {
        const result = await fillScopeWithAI(aiOptions);
        onResult(result, "scope");
      } else if (mode === "editContent") {
        const result = await fillContentWithAI(aiOptions);
        onResult(result, "contentReplace");
      } else {
        const result = await fillFormWithAI(aiOptions);
        onResult(result, "form");
      }
      statusEl.className = "bpm-ai-status bpm-ai-status-success";
      statusEl.setText(getSuccessMessage(mode));
    } catch (error) {
      statusEl.className = "bpm-ai-status bpm-ai-status-error";
      statusEl.setText(
        error instanceof AIFormFillerError
          ? error.message
          : "An unexpected error occurred.",
      );
    } finally {
      fillBtn.disabled = false;
      textarea.disabled = false;
    }
  };

  fillBtn.addEventListener("click", () => void runAIFill());

  textarea.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      void runAIFill();
    }
  });
}
