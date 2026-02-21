import { Modal, Notice, Platform } from "obsidian";
import type { App, TFile } from "obsidian";
import type {
  Operation,
  OperationScope,
  FileFilter,
  ValueType,
  ListMode,
  DeleteMode,
} from "../../types";
import { EMPTY_FILTER } from "../../types";
import type { CommandManager } from "@real1ty-obsidian-plugins";
import type { HistoryStore } from "../../core/history-store";
import type { SettingsStore } from "../../core/settings-store";
import {
  executeOperations,
  collectAndFilterFiles,
  executeReorder,
} from "../../core/executor";
import {
  analyzeProperties,
  analyzePropertyOrder,
} from "../../core/property-analyzer";
import type { AnalysisResult } from "../../core/property-analyzer";
import { buildDeleteCommands } from "../../core/file-deleter";
import { executeCommandsConcurrently } from "../../core/concurrent-executor";
import { MacroCommand } from "@real1ty-obsidian-plugins";
import { MinimizedBatchModalManager } from "../../core/minimized-modal-manager";
import type { MinimizedBatchModalState } from "../../core/minimized-modal-manager";
import {
  fillFormWithAI,
  fillScopeWithAI,
  AIFormFillerError,
} from "../../core/ai-form-filler";
import type {
  AIFormFillerResult,
  AIScopeResult,
  AIFillProgress,
} from "../../core/ai-form-filler";
import { AI_DEFAULTS, PLUGIN_ID } from "../../constants";
import { DiffModal } from "./diff-modal";
import { ProgressModal } from "./progress-modal";

type ModalMode = "properties" | "deleteFiles" | "orderProperties";

interface SetPairState {
  key: string;
  valueType: ValueType;
  stringValue: string;
  numberValue: string;
  booleanValue: boolean;
  listValues: string[];
  listMode: ListMode;
  objectValue: string;
}

interface DeleteKeyState {
  key: string;
  deleteMode: DeleteMode;
  valuesToRemove: string[];
}

const VALUE_TYPES: Array<{ value: ValueType; label: string }> = [
  { value: "string", label: "String" },
  { value: "number", label: "Number" },
  { value: "boolean", label: "Boolean" },
  { value: "list", label: "List" },
  { value: "date", label: "Date" },
  { value: "datetime", label: "Datetime" },
  { value: "object", label: "Object (JSON)" },
];

function createDefaultSetPair(): SetPairState {
  return {
    key: "",
    valueType: "string",
    stringValue: "",
    numberValue: "",
    booleanValue: false,
    listValues: [""],
    listMode: "replace",
    objectValue: "",
  };
}

function createDefaultDeleteKey(): DeleteKeyState {
  return { key: "", deleteMode: "property", valuesToRemove: [""] };
}

export class BatchOperationModal extends Modal {
  private folderPath: string;
  private commandManager: CommandManager;
  private historyStore: HistoryStore;
  private settingsStore: SettingsStore;

  private mode: ModalMode = "properties";
  private includeSubfolders = true;
  private filter: FileFilter = { ...EMPTY_FILTER };

  private deleteKeys: DeleteKeyState[] = [createDefaultDeleteKey()];
  private setPairs: SetPairState[] = [createDefaultSetPair()];
  private transformCode = "";

  private analysisResult: AnalysisResult | null = null;
  private analysisPanelEl: HTMLElement | null = null;

  private matchedFiles: TFile[] = [];
  private deleteConfirmActive = false;

  private propertyOrder: string[] = [];
  private orderFiles: TFile[] = [];

  private aiPromptText = "";
  private selectedPromptIds = new Set<string>();

  private pendingRestoreState: MinimizedBatchModalState | null = null;
  private isClosingForReal = false;
  private isUndoRedoRestore = false;

  constructor(
    app: App,
    folderPath: string,
    commandManager: CommandManager,
    historyStore: HistoryStore,
    settingsStore: SettingsStore,
  ) {
    super(app);
    this.folderPath = folderPath;
    this.commandManager = commandManager;
    this.historyStore = historyStore;
    this.settingsStore = settingsStore;
  }

  setRestoreState(state: MinimizedBatchModalState): void {
    this.pendingRestoreState = state;
  }

  onOpen(): void {
    if (this.pendingRestoreState) {
      this.pushSnapshot();
      this.restoreFromState(this.pendingRestoreState);
      this.pendingRestoreState = null;
    }
    this.render();

    this.modalEl.addEventListener("keydown", (e: KeyboardEvent) => {
      const mod = Platform.isMacOS ? e.metaKey : e.ctrlKey;
      if (!mod || e.key.toLowerCase() !== "z") return;

      e.preventDefault();
      e.stopPropagation();

      if (e.shiftKey) {
        this.redoForm();
      } else {
        this.undoForm();
      }
    });
  }

  onClose(): void {
    if (!this.isClosingForReal) {
      this.minimize();
      return;
    }
    this.contentEl.empty();
  }

  /**
   * Close the modal for real without minimizing.
   * Used after successful apply/delete operations.
   */
  forceClose(): void {
    this.isClosingForReal = true;
    this.close();
  }

  private renderHeader(container: HTMLElement): void {
    const header = container.createDiv({ cls: "bpm-modal-header" });
    header.createEl("h2", { text: "Batch Operations" });

    const controls = header.createDiv({ cls: "bpm-modal-header-controls" });

    const undoBtn = controls.createEl("button", {
      text: "↩",
      cls: "bpm-btn bpm-btn-icon",
      attr: { title: `Undo (${Platform.isMacOS ? "⌘" : "Ctrl"}+Z)` },
    });
    undoBtn.disabled = !MinimizedBatchModalManager.canUndo();
    undoBtn.addEventListener("click", () => this.undoForm());

    const redoBtn = controls.createEl("button", {
      text: "↪",
      cls: "bpm-btn bpm-btn-icon",
      attr: { title: `Redo (${Platform.isMacOS ? "⌘" : "Ctrl"}+Shift+Z)` },
    });
    redoBtn.disabled = !MinimizedBatchModalManager.canRedo();
    redoBtn.addEventListener("click", () => this.redoForm());

    const clearBtn = controls.createEl("button", {
      text: "Clear",
      cls: "bpm-btn",
      attr: { title: "Clear all input fields" },
    });
    clearBtn.addEventListener("click", () => {
      this.pushSnapshot();
      this.clearAllFields();
      this.render();
    });

    const minimizeBtn = controls.createEl("button", {
      text: "−",
      cls: "bpm-btn bpm-btn-minimize",
      attr: { title: "Minimize modal" },
    });
    minimizeBtn.addEventListener("click", () => {
      this.minimize();
    });
  }

  private clearAllFields(): void {
    this.folderPath = "";
    this.includeSubfolders = true;
    this.filter = { ...EMPTY_FILTER };
    this.deleteKeys = [createDefaultDeleteKey()];
    this.setPairs = [createDefaultSetPair()];
    this.transformCode = "";
    this.analysisResult = null;
    this.matchedFiles = [];
    this.deleteConfirmActive = false;
    this.propertyOrder = [];
    this.orderFiles = [];
  }

  private minimize(): void {
    const state = this.extractState();
    MinimizedBatchModalManager.saveState(state);
    this.isClosingForReal = true;
    new Notice("Modal minimized — restore via command palette");
    this.close();
  }

  private extractState(): MinimizedBatchModalState {
    return {
      mode: this.mode,
      folderPath: this.folderPath,
      includeSubfolders: this.includeSubfolders,
      filter: { ...this.filter },
      deleteKeys: this.deleteKeys.map((dk) => ({
        key: dk.key,
        deleteMode: dk.deleteMode,
        valuesToRemove: [...dk.valuesToRemove],
      })),
      setPairs: this.setPairs.map((sp) => ({
        key: sp.key,
        valueType: sp.valueType,
        stringValue: sp.stringValue,
        numberValue: sp.numberValue,
        booleanValue: sp.booleanValue,
        listValues: [...sp.listValues],
        listMode: sp.listMode,
        objectValue: sp.objectValue,
      })),
      transformCode: this.transformCode,
    };
  }

  private restoreFromState(state: MinimizedBatchModalState): void {
    this.mode = state.mode;
    this.folderPath = state.folderPath;
    this.includeSubfolders = state.includeSubfolders;
    this.filter = { ...state.filter };
    this.deleteKeys = state.deleteKeys.map((dk) => ({
      key: dk.key,
      deleteMode: dk.deleteMode as DeleteMode,
      valuesToRemove: [...dk.valuesToRemove],
    }));
    this.setPairs = state.setPairs.map((sp) => ({
      key: sp.key,
      valueType: sp.valueType as ValueType,
      stringValue: sp.stringValue,
      numberValue: sp.numberValue,
      booleanValue: sp.booleanValue,
      listValues: [...sp.listValues],
      listMode: sp.listMode as ListMode,
      objectValue: sp.objectValue,
    }));
    this.transformCode = state.transformCode;
  }

  private pushSnapshot(): void {
    MinimizedBatchModalManager.pushSnapshot(this.extractState());
  }

  private undoForm(): void {
    const previous = MinimizedBatchModalManager.undo(this.extractState());
    if (!previous) return;
    this.isUndoRedoRestore = true;
    this.restoreFromState(previous);
    this.isUndoRedoRestore = false;
    this.render();
  }

  private redoForm(): void {
    const next = MinimizedBatchModalManager.redo(this.extractState());
    if (!next) return;
    this.isUndoRedoRestore = true;
    this.restoreFromState(next);
    this.isUndoRedoRestore = false;
    this.render();
  }

  private render(): void {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.addClass("bpm-modal");

    this.renderHeader(contentEl);
    this.renderAISection(contentEl);

    this.renderTabBar(contentEl);
    this.renderScopeSection(contentEl);
    this.renderFilterSection(contentEl);
    this.analysisPanelEl = contentEl.createDiv({ cls: "bpm-analysis-panel" });
    this.renderAnalysisPanel();

    if (this.mode === "properties") {
      this.renderDeleteSection(contentEl);
      this.renderSetSection(contentEl);
      this.renderTransformSection(contentEl);
      this.renderActions(contentEl);
    } else if (this.mode === "orderProperties") {
      this.renderOrderingSection(contentEl);
      this.renderOrderActions(contentEl);
    } else {
      this.renderFileListSection(contentEl);
      this.renderDeleteFilesActions(contentEl);
    }
  }

  private resolveAIModel(): {
    model: string;
    provider: "openai" | "anthropic";
    label: string;
  } | null {
    const settings = this.settingsStore.currentSettings;
    const selectedModel = AI_DEFAULTS.MODEL_OPTIONS[settings.aiModel]
      ? settings.aiModel
      : AI_DEFAULTS.DEFAULT_MODEL;
    const modelOption = AI_DEFAULTS.MODEL_OPTIONS[selectedModel];
    if (!modelOption) return null;
    return {
      model: selectedModel,
      provider: modelOption.provider,
      label: modelOption.label,
    };
  }

  private resolveAIApiKey(): {
    apiKey: string;
    model: string;
    provider: "openai" | "anthropic";
  } | null {
    const modelInfo = this.resolveAIModel();
    if (!modelInfo) return null;

    const settings = this.settingsStore.currentSettings;
    const secretName =
      modelInfo.provider === "anthropic"
        ? settings.anthropicApiKeySecretName
        : settings.openaiApiKeySecretName;

    if (!secretName) return null;

    const apiKey = this.settingsStore.getSecret(secretName);
    if (!apiKey) return null;

    return { apiKey, model: modelInfo.model, provider: modelInfo.provider };
  }

  private renderAISection(container: HTMLElement): void {
    if (!this.settingsStore.currentSettings.aiEnabled) return;

    const modelInfo = this.resolveAIModel();
    if (!modelInfo) return;

    this.renderCollapsibleSection(container, "AI Assistant", (body) => {
      const resolved = this.resolveAIApiKey();
      if (!resolved) {
        body.addClass("bpm-ai-section");
        const providerName =
          modelInfo.provider === "anthropic" ? "Anthropic" : "OpenAI";
        body.createEl("p", {
          cls: "bpm-hint",
          text: `Selected model: ${modelInfo.label}. Configure your ${providerName} API key in Settings → Batch Properties Manipulator → AI Assistant to enable this feature.`,
        });
        return;
      }
      this.renderAISectionBody(body, resolved);
    });
  }

  private get isScopeOnlyMode(): boolean {
    return this.mode === "deleteFiles" || this.mode === "orderProperties";
  }

  private renderAISectionBody(
    body: HTMLElement,
    resolved: {
      apiKey: string;
      model: string;
      provider: "openai" | "anthropic";
    },
  ): void {
    body.addClass("bpm-ai-section");

    const hintRow = body.createDiv({ cls: "bpm-ai-header" });
    hintRow.createSpan({
      text: `${Platform.isMacOS ? "⌘" : "Ctrl"}+Enter to fill`,
      cls: "bpm-hint",
    });

    const customPrompts = this.settingsStore.currentSettings.customPrompts;
    if (customPrompts.length > 0) {
      const chipsRow = body.createDiv({ cls: "bpm-prompt-chips" });
      for (const prompt of customPrompts) {
        const chip = chipsRow.createEl("button", {
          text: prompt.title,
          cls: `bpm-prompt-chip${this.selectedPromptIds.has(prompt.id) ? " bpm-prompt-chip-active" : ""}`,
        });
        chip.addEventListener("click", () => {
          if (this.selectedPromptIds.has(prompt.id)) {
            this.selectedPromptIds.delete(prompt.id);
            chip.removeClass("bpm-prompt-chip-active");
          } else {
            this.selectedPromptIds.add(prompt.id);
            chip.addClass("bpm-prompt-chip-active");
          }
        });
      }
    }

    const inputRow = body.createDiv({ cls: "bpm-ai-input-row" });

    const placeholder = this.isScopeOnlyMode
      ? 'e.g. "All files in Projects/ that have status: draft"'
      : 'e.g. "Set status to published for all files in Projects/ that have draft: true"';

    const textarea = inputRow.createEl("textarea", {
      cls: "bpm-ai-textarea",
      placeholder,
    });
    textarea.rows = 2;
    textarea.value = this.aiPromptText;
    textarea.addEventListener("input", () => {
      this.aiPromptText = textarea.value;
    });

    const btnLabel = this.isScopeOnlyMode ? "Fill Filters" : "Fill Form";
    const fillBtn = inputRow.createEl("button", {
      text: btnLabel,
      cls: "bpm-btn bpm-btn-cta bpm-ai-fill-btn",
    });

    const statusEl = body.createDiv({ cls: "bpm-ai-status bpm-hidden" });

    const runAIFill = async () => {
      if (!this.aiPromptText.trim()) {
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
        const selectedPrompts = this.settingsStore.currentSettings.customPrompts
          .filter((p) => this.selectedPromptIds.has(p.id))
          .map((p) => ({ title: p.title, content: p.content }));
        const promptsArg =
          selectedPrompts.length > 0 ? selectedPrompts : undefined;

        if (this.isScopeOnlyMode) {
          const result = await fillScopeWithAI(
            this.app,
            resolved.apiKey,
            resolved.model,
            resolved.provider,
            this.aiPromptText,
            this.folderPath,
            this.includeSubfolders,
            onProgress,
            promptsArg,
          );
          this.pushSnapshot();
          this.applyScopeResult(result);
        } else {
          const result = await fillFormWithAI(
            this.app,
            resolved.apiKey,
            resolved.model,
            resolved.provider,
            this.aiPromptText,
            this.folderPath,
            this.includeSubfolders,
            onProgress,
            promptsArg,
          );
          this.pushSnapshot();
          this.applyAIResult(result);
        }
        await this.runAnalysis();
        statusEl.className = "bpm-ai-status bpm-ai-status-success";
        const successMsg = this.isScopeOnlyMode
          ? "Filters filled successfully. Review the scope and filters below."
          : "Form filled successfully. Review the fields below.";
        statusEl.setText(successMsg);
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

  private applyScopeResult(result: AIScopeResult): void {
    this.folderPath = result.folderPath;
    this.includeSubfolders = result.includeSubfolders;
    this.filter = {
      filenameJs: result.filenameFilter,
      frontmatterJs: result.frontmatterFilter,
      contentJs: result.contentFilter,
    };

    this.analysisResult = null;
    this.matchedFiles = [];
    this.propertyOrder = [];
    this.orderFiles = [];

    this.render();
  }

  private applyAIResult(result: AIFormFillerResult): void {
    this.folderPath = result.folderPath;
    this.includeSubfolders = result.includeSubfolders;
    this.filter = {
      filenameJs: result.filenameFilter,
      frontmatterJs: result.frontmatterFilter,
      contentJs: result.contentFilter,
    };

    this.deleteKeys =
      result.deleteProperties.length > 0
        ? result.deleteProperties.map((dp) => ({
            key: dp.key,
            deleteMode: dp.deleteMode,
            valuesToRemove:
              dp.valuesToRemove.length > 0 ? dp.valuesToRemove : [""],
          }))
        : [createDefaultDeleteKey()];

    this.setPairs =
      result.setProperties.length > 0
        ? result.setProperties.map((sp) => {
            const pair = createDefaultSetPair();
            pair.key = sp.key;
            pair.valueType = sp.valueType;
            pair.listMode = sp.listMode;

            switch (sp.valueType) {
              case "string":
              case "date":
              case "datetime":
                pair.stringValue = sp.value;
                break;
              case "number":
                pair.numberValue = sp.value;
                break;
              case "boolean":
                pair.booleanValue = sp.value === "true";
                break;
              case "list":
                try {
                  const parsed = JSON.parse(sp.value) as string[];
                  pair.listValues =
                    Array.isArray(parsed) && parsed.length > 0
                      ? parsed.map(String)
                      : [""];
                } catch {
                  pair.listValues = [sp.value];
                }
                break;
              case "object":
                pair.objectValue = sp.value;
                break;
            }

            return pair;
          })
        : [createDefaultSetPair()];

    this.transformCode = result.transformCode;

    this.analysisResult = null;
    this.matchedFiles = [];

    this.render();
  }

  private renderTabBar(container: HTMLElement): void {
    const tabBar = container.createDiv({ cls: "bpm-tab-bar" });

    const propertiesTab = tabBar.createEl("button", {
      text: "Edit Properties",
      cls: `bpm-tab ${this.mode === "properties" ? "bpm-tab-active" : ""}`,
    });
    propertiesTab.addEventListener("click", () => {
      if (this.mode !== "properties") {
        this.mode = "properties";
        this.deleteConfirmActive = false;
        this.render();
      }
    });

    const deleteTab = tabBar.createEl("button", {
      text: "Delete Files",
      cls: `bpm-tab ${this.mode === "deleteFiles" ? "bpm-tab-active" : ""}`,
    });
    deleteTab.addEventListener("click", () => {
      if (this.mode !== "deleteFiles") {
        this.mode = "deleteFiles";
        this.deleteConfirmActive = false;
        this.render();
      }
    });

    const orderTab = tabBar.createEl("button", {
      text: "Order Properties",
      cls: `bpm-tab ${this.mode === "orderProperties" ? "bpm-tab-active" : ""}`,
    });
    orderTab.addEventListener("click", () => {
      if (this.mode !== "orderProperties") {
        this.mode = "orderProperties";
        this.render();
      }
    });
  }

  private renderCollapsibleSection(
    container: HTMLElement,
    label: string,
    renderBody: (body: HTMLElement) => void,
    startCollapsed = false,
  ): HTMLElement {
    const section = container.createDiv({ cls: "bpm-section" });
    const header = section.createDiv({ cls: "bpm-section-header" });
    const toggle = header.createSpan({
      cls: "bpm-toggle-icon",
      text: startCollapsed ? "▶" : "▼",
    });
    header.createSpan({ text: label });

    const body = section.createDiv({ cls: "bpm-section-body" });
    if (startCollapsed) body.addClass("bpm-hidden");
    renderBody(body);

    header.addEventListener("click", () => {
      const hidden = body.hasClass("bpm-hidden");
      body.toggleClass("bpm-hidden", !hidden);
      toggle.setText(hidden ? "▼" : "▶");
    });

    return section;
  }

  private get operationScope(): OperationScope {
    const trimmed = this.folderPath.trim();
    return trimmed && trimmed !== "/" ? "folder" : "vault";
  }

  private renderScopeSection(container: HTMLElement): void {
    this.renderCollapsibleSection(container, "Scope", (body) => {
      const dirRow = body.createDiv({ cls: "bpm-filter-row" });
      dirRow.createEl("label", { text: "Directory", cls: "bpm-filter-label" });
      const dirInput = dirRow.createEl("input", {
        type: "text",
        placeholder: "Leave empty for entire vault",
        cls: "bpm-filter-input",
      });
      dirInput.value = this.folderPath;
      dirInput.addEventListener("input", () => {
        this.folderPath = dirInput.value;
        const isFolder =
          this.folderPath.trim() !== "" && this.folderPath.trim() !== "/";
        subfolderRow.style.display = isFolder ? "" : "none";
        this.clearAnalysis();
      });

      const subfolderRow = body.createDiv({ cls: "bpm-row" });
      subfolderRow.createEl("label", { text: "Include subfolders" });
      const checkbox = subfolderRow.createEl("input", { type: "checkbox" });
      checkbox.checked = this.includeSubfolders;
      const isFolder =
        this.folderPath.trim() !== "" && this.folderPath.trim() !== "/";
      subfolderRow.style.display = isFolder ? "" : "none";

      checkbox.addEventListener("change", () => {
        this.includeSubfolders = checkbox.checked;
        this.clearAnalysis();
      });
    });
  }

  private renderFilterSection(container: HTMLElement): void {
    this.renderCollapsibleSection(container, "Filter", (body) => {
      body.createEl("p", {
        cls: "bpm-hint",
        text: "Narrow which files are targeted. All filters are ANDed together. Leave blank to match all files in scope.",
      });

      // Filename JS
      body.createEl("label", {
        text: "Filename filter",
        cls: "bpm-filter-label",
      });
      body.createEl("p", {
        cls: "bpm-hint",
        text: "Expression on the filename. Available: includes(), startsWith(), endsWith(), matches(/regex/), filePath. Chain with && / ||.",
      });
      const filenameTextarea = body.createEl("textarea", {
        cls: "bpm-transform-editor",
      });
      filenameTextarea.placeholder = "startsWith('2024-') && includes('draft')";
      filenameTextarea.value = this.filter.filenameJs;
      filenameTextarea.rows = 3;
      filenameTextarea.addEventListener("input", () => {
        this.filter.filenameJs = filenameTextarea.value;
        this.clearAnalysis();
      });

      // Frontmatter JS
      body.createEl("label", {
        text: "Frontmatter filter",
        cls: "bpm-filter-label",
      });
      body.createEl("p", {
        cls: "bpm-hint",
        text: "Expression using property names directly. Chain with && / ||.",
      });
      const fmTextarea = body.createEl("textarea", {
        cls: "bpm-transform-editor",
      });
      fmTextarea.placeholder = "status === 'draft' && category !== undefined";
      fmTextarea.value = this.filter.frontmatterJs;
      fmTextarea.rows = 3;
      fmTextarea.addEventListener("input", () => {
        this.filter.frontmatterJs = fmTextarea.value;
        this.clearAnalysis();
      });

      // Content JS
      body.createEl("label", {
        text: "Content filter",
        cls: "bpm-filter-label",
      });
      body.createEl("p", {
        cls: "bpm-hint",
        text: "Expression on the note body. Available: includes(), startsWith(), endsWith(), matches(/regex/). Slow — reads each file.",
      });
      const contentTextarea = body.createEl("textarea", {
        cls: "bpm-transform-editor",
      });
      contentTextarea.placeholder = "includes('TODO') && !includes('DONE')";
      contentTextarea.value = this.filter.contentJs;
      contentTextarea.rows = 3;
      contentTextarea.addEventListener("input", () => {
        this.filter.contentJs = contentTextarea.value;
        this.clearAnalysis();
      });

      const analyzeBtn = body.createEl("button", {
        text: "Analyze",
        cls: "bpm-btn bpm-btn-analyze",
      });
      analyzeBtn.addEventListener("click", () => void this.runAnalysis());
    });
  }

  private async runAnalysis(): Promise<void> {
    const collectOptions = this.buildCollectOptions();

    this.analysisResult = await analyzeProperties(this.app, collectOptions);
    this.matchedFiles = await collectAndFilterFiles(this.app, collectOptions);

    if (this.mode === "orderProperties") {
      const orderResult = await analyzePropertyOrder(this.app, collectOptions);
      this.propertyOrder = orderResult.propertyOrder;
      this.orderFiles = orderResult.matchedFiles;
    }

    this.renderAnalysisPanel();

    if (this.mode === "deleteFiles" || this.mode === "orderProperties") {
      this.render();
    }
  }

  private clearAnalysis(): void {
    this.analysisResult = null;
    this.matchedFiles = [];
    this.propertyOrder = [];
    this.orderFiles = [];
    this.renderAnalysisPanel();
  }

  private renderAnalysisPanel(): void {
    if (!this.analysisPanelEl) return;
    this.analysisPanelEl.empty();

    if (!this.analysisResult) return;

    const result = this.analysisResult;

    const header = this.analysisPanelEl.createDiv({
      cls: "bpm-analysis-header",
    });
    header.createSpan({
      text: `${result.matchedFileCount} / ${result.scopeFileCount} files matched`,
      cls: "bpm-analysis-count",
    });

    if (this.mode === "properties" || this.mode === "orderProperties") {
      this.renderAnalysisFileList(this.analysisPanelEl);
    }
    if (this.mode !== "orderProperties") {
      this.renderAnalysisProperties(this.analysisPanelEl);
    }
  }

  private renderAnalysisFileList(container: HTMLElement): void {
    if (this.matchedFiles.length === 0) return;

    const paths = this.matchedFiles.map((f) => f.path);
    this.renderCollapsibleSection(
      container,
      `Matched Files (${this.matchedFiles.length})`,
      (body) => {
        this.renderPaginatedFileList(body, paths, true);
      },
      true,
    );
  }

  private renderAnalysisProperties(container: HTMLElement): void {
    if (!this.analysisResult) return;
    const result = this.analysisResult;

    if (result.properties.length === 0) {
      container.createEl("p", {
        text: "No frontmatter properties found in matched files.",
        cls: "bpm-hint",
      });
      return;
    }

    this.renderCollapsibleSection(
      container,
      `Properties (${result.properties.length})`,
      (body) => {
        const table = body.createEl("table", { cls: "bpm-prop-table" });
        const thead = table.createEl("thead");
        const headerRow = thead.createEl("tr");
        headerRow.createEl("th", { text: "Property" });
        headerRow.createEl("th", { text: "Files" });
        headerRow.createEl("th", { text: "Value" });

        const tbody = table.createEl("tbody");

        for (const stat of result.properties) {
          const row = tbody.createEl("tr");

          const keyCell = row.createEl("td", {
            cls: "bpm-prop-key bpm-copyable",
          });
          keyCell.setText(stat.key);
          keyCell.addEventListener(
            "click",
            () => void this.copyToClipboard(stat.key),
          );

          row.createEl("td", {
            text: `${stat.fileCount} / ${result.matchedFileCount}`,
            cls: "bpm-prop-count",
          });

          const valueCell = row.createEl("td", { cls: "bpm-prop-value" });
          if (stat.hasSharedValue) {
            const display =
              stat.sharedValue === null || stat.sharedValue === undefined
                ? "(null)"
                : typeof stat.sharedValue === "object"
                  ? JSON.stringify(stat.sharedValue)
                  : String(stat.sharedValue);
            valueCell.setText(display);
            valueCell.addClass("bpm-prop-shared");
            valueCell.addClass("bpm-copyable");
            valueCell.addEventListener(
              "click",
              () => void this.copyToClipboard(display),
            );
          } else {
            valueCell.setText("(varies)");
            valueCell.addClass("bpm-prop-varies");
          }
        }
      },
      true,
    );
  }

  private async copyToClipboard(text: string): Promise<void> {
    await navigator.clipboard.writeText(text);
    new Notice(`Copied: ${text.length > 40 ? text.slice(0, 40) + "…" : text}`);
  }

  private renderPaginatedFileList(
    container: HTMLElement,
    paths: string[],
    copyable: boolean,
  ): void {
    const listEl = container.createDiv({ cls: "bpm-file-list" });
    let visibleCount = Math.min(
      this.settingsStore.currentSettings.fileListPageSize,
      paths.length,
    );

    const renderItems = () => {
      listEl.empty();
      const visible = paths.slice(0, visibleCount);
      for (const path of visible) {
        const item = listEl.createDiv({
          cls: `bpm-file-list-item${copyable ? " bpm-copyable" : ""}`,
          text: path,
        });
        if (copyable) {
          item.addEventListener("click", () => void this.copyToClipboard(path));
        }
        item.addEventListener("mouseenter", (e) => {
          this.emitHoverPreview(item, e, path);
        });
      }

      if (visibleCount < paths.length) {
        const remaining = paths.length - visibleCount;
        const loadMoreBtn = listEl.createEl("button", {
          text: `Load more (${remaining} remaining)`,
          cls: "bpm-btn bpm-btn-load-more",
        });
        loadMoreBtn.addEventListener("click", () => {
          visibleCount = Math.min(
            visibleCount + this.settingsStore.currentSettings.fileListPageSize,
            paths.length,
          );
          renderItems();
        });
      }
    };

    renderItems();
  }

  private emitHoverPreview(
    targetEl: HTMLElement,
    event: MouseEvent,
    linktext: string,
  ): void {
    this.app.workspace.trigger("hover-link", {
      event,
      source: PLUGIN_ID,
      hoverParent: this.containerEl,
      targetEl,
      linktext,
      sourcePath: this.app.workspace.getActiveFile()?.path ?? "",
    });
  }

  private renderFileListSection(container: HTMLElement): void {
    const label =
      this.matchedFiles.length > 0
        ? `Files to Delete (${this.matchedFiles.length})`
        : "Files to Delete";
    this.renderCollapsibleSection(
      container,
      label,
      (body) => {
        if (this.matchedFiles.length === 0) {
          body.createEl("p", {
            cls: "bpm-hint",
            text: 'No files matched. Click "Analyze" in the Filter section to find files.',
          });
          return;
        }

        body.createEl("div", {
          cls: "bpm-file-list-header",
          text: `${this.matchedFiles.length} file${this.matchedFiles.length === 1 ? "" : "s"} will be deleted`,
        });

        const paths = this.matchedFiles.map((f) => f.path);
        this.renderPaginatedFileList(body, paths, false);
      },
      true,
    );
  }

  private renderDeleteFilesActions(container: HTMLElement): void {
    const actionsEl = container.createDiv({ cls: "bpm-actions" });

    if (this.matchedFiles.length === 0) return;

    if (!this.deleteConfirmActive) {
      const deleteBtn = actionsEl.createEl("button", {
        text: `Delete ${this.matchedFiles.length} file${this.matchedFiles.length === 1 ? "" : "s"}`,
        cls: "bpm-btn bpm-btn-warning",
      });
      deleteBtn.addEventListener("click", () => {
        this.deleteConfirmActive = true;
        this.render();
      });
    } else {
      const warningEl = actionsEl.createDiv({ cls: "bpm-delete-warning" });
      warningEl.createSpan({
        text: `Are you sure? This will move ${this.matchedFiles.length} file${this.matchedFiles.length === 1 ? "" : "s"} to trash.`,
      });

      const confirmBtn = warningEl.createEl("button", {
        text: "Confirm Delete",
        cls: "bpm-btn bpm-btn-warning",
      });
      confirmBtn.addEventListener("click", () => void this.runDeleteFiles());

      const cancelBtn = warningEl.createEl("button", {
        text: "Cancel",
        cls: "bpm-btn",
      });
      cancelBtn.addEventListener("click", () => {
        this.deleteConfirmActive = false;
        this.render();
      });
    }
  }

  private renderDeleteSection(container: HTMLElement): void {
    this.renderCollapsibleSection(
      container,
      "Delete Properties",
      (body) => {
        const listEl = body.createDiv({ cls: "bpm-key-list" });

        const render = () => {
          listEl.empty();
          this.deleteKeys.forEach((entry, index) => {
            const row = listEl.createDiv({ cls: "bpm-delete-row" });

            const topRow = row.createDiv({ cls: "bpm-row" });
            const input = topRow.createEl("input", {
              type: "text",
              placeholder: "property name",
            });
            input.value = entry.key;
            input.addEventListener("input", () => {
              this.deleteKeys[index].key = input.value;
            });

            const modeSelect = topRow.createEl("select", {
              cls: "bpm-delete-mode",
            });
            modeSelect.createEl("option", {
              text: "Delete property",
              value: "property",
            });
            modeSelect.createEl("option", {
              text: "Remove values from list",
              value: "values",
            });
            modeSelect.value = entry.deleteMode;

            const removeBtn = topRow.createEl("button", {
              text: "✕",
              cls: "bpm-btn-icon",
            });
            removeBtn.addEventListener("click", () => {
              this.pushSnapshot();
              this.deleteKeys.splice(index, 1);
              render();
            });

            const valuesContainer = row.createDiv({ cls: "bpm-list-editor" });
            if (entry.deleteMode === "property")
              valuesContainer.addClass("bpm-hidden");

            const renderValues = () => {
              valuesContainer.empty();
              entry.valuesToRemove.forEach((val, vi) => {
                const valRow = valuesContainer.createDiv({
                  cls: "bpm-list-item",
                });
                const valInput = valRow.createEl("input", {
                  type: "text",
                  placeholder: "value to remove",
                });
                valInput.value = val;
                valInput.addEventListener("input", () => {
                  entry.valuesToRemove[vi] = valInput.value;
                });
                const valRemoveBtn = valRow.createEl("button", {
                  text: "✕",
                  cls: "bpm-btn-icon",
                });
                valRemoveBtn.addEventListener("click", () => {
                  entry.valuesToRemove.splice(vi, 1);
                  if (entry.valuesToRemove.length === 0)
                    entry.valuesToRemove.push("");
                  renderValues();
                });
              });
              const addValBtn = valuesContainer.createEl("button", {
                text: "+ Add value",
                cls: "bpm-btn bpm-btn-add",
              });
              addValBtn.addEventListener("click", () => {
                entry.valuesToRemove.push("");
                renderValues();
              });
            };

            renderValues();

            modeSelect.addEventListener("change", () => {
              this.pushSnapshot();
              this.deleteKeys[index].deleteMode =
                modeSelect.value as DeleteMode;
              valuesContainer.toggleClass(
                "bpm-hidden",
                modeSelect.value === "property",
              );
            });
          });
        };

        render();

        const addBtn = body.createEl("button", {
          text: "+ Add property",
          cls: "bpm-btn bpm-btn-add",
        });
        addBtn.addEventListener("click", () => {
          this.pushSnapshot();
          this.deleteKeys.push(createDefaultDeleteKey());
          render();
        });
      },
      true,
    );
  }

  private renderSetSection(container: HTMLElement): void {
    this.renderCollapsibleSection(
      container,
      "Set / Add Properties",
      (body) => {
        const listEl = body.createDiv({ cls: "bpm-key-list" });

        const render = () => {
          listEl.empty();
          this.setPairs.forEach((pair, index) => {
            const wrapper = listEl.createDiv({ cls: "bpm-set-row" });

            const topRow = wrapper.createDiv({ cls: "bpm-row" });
            const keyInput = topRow.createEl("input", {
              type: "text",
              placeholder: "key",
            });
            keyInput.value = pair.key;
            keyInput.addEventListener("input", () => {
              this.setPairs[index].key = keyInput.value;
            });

            const typeSelect = topRow.createEl("select", {
              cls: "bpm-type-select",
            });
            for (const vt of VALUE_TYPES) {
              typeSelect.createEl("option", {
                text: vt.label,
                value: vt.value,
              });
            }
            typeSelect.value = pair.valueType;

            const removeBtn = topRow.createEl("button", {
              text: "✕",
              cls: "bpm-btn-icon",
            });
            removeBtn.addEventListener("click", () => {
              this.pushSnapshot();
              this.setPairs.splice(index, 1);
              render();
            });

            const valueCell = wrapper.createDiv({ cls: "bpm-value-cell" });

            const renderValueInput = () => {
              valueCell.empty();
              this.renderValueWidget(valueCell, pair, index);
            };

            renderValueInput();

            typeSelect.addEventListener("change", () => {
              this.pushSnapshot();
              this.setPairs[index].valueType = typeSelect.value as ValueType;
              renderValueInput();
            });
          });
        };

        render();

        const addBtn = body.createEl("button", {
          text: "+ Add pair",
          cls: "bpm-btn bpm-btn-add",
        });
        addBtn.addEventListener("click", () => {
          this.pushSnapshot();
          this.setPairs.push(createDefaultSetPair());
          render();
        });
      },
      true,
    );
  }

  private renderValueWidget(
    container: HTMLElement,
    pair: SetPairState,
    index: number,
  ): void {
    switch (pair.valueType) {
      case "string": {
        const input = container.createEl("input", {
          type: "text",
          placeholder: "value",
        });
        input.value = pair.stringValue;
        input.addEventListener("input", () => {
          this.setPairs[index].stringValue = input.value;
        });
        break;
      }
      case "number": {
        const input = container.createEl("input", {
          type: "number",
          placeholder: "0",
        });
        input.value = pair.numberValue;
        input.addEventListener("input", () => {
          this.setPairs[index].numberValue = input.value;
        });
        break;
      }
      case "boolean": {
        const wrapper = container.createDiv({ cls: "bpm-checkbox-wrapper" });
        const checkbox = wrapper.createEl("input", { type: "checkbox" });
        checkbox.checked = pair.booleanValue;
        wrapper.createEl("label", {
          text: pair.booleanValue ? "true" : "false",
        });
        checkbox.addEventListener("change", () => {
          this.setPairs[index].booleanValue = checkbox.checked;
          wrapper
            .querySelector("label")!
            .setText(checkbox.checked ? "true" : "false");
        });
        break;
      }
      case "list": {
        const modeRow = container.createDiv({ cls: "bpm-row bpm-list-mode" });
        modeRow.createEl("label", { text: "Mode:" });
        const modeSelect = modeRow.createEl("select", { cls: "bpm-select" });
        modeSelect.createEl("option", { text: "Replace", value: "replace" });
        modeSelect.createEl("option", { text: "Append", value: "append" });
        modeSelect.value = pair.listMode;
        modeSelect.addEventListener("change", () => {
          this.setPairs[index].listMode = modeSelect.value as ListMode;
        });

        const listEditor = container.createDiv({ cls: "bpm-list-editor" });

        const renderList = () => {
          listEditor.empty();
          pair.listValues.forEach((val, vi) => {
            const itemRow = listEditor.createDiv({ cls: "bpm-list-item" });
            const itemInput = itemRow.createEl("input", {
              type: "text",
              placeholder: "list item",
            });
            itemInput.value = val;
            itemInput.addEventListener("input", () => {
              this.setPairs[index].listValues[vi] = itemInput.value;
            });
            const removeItemBtn = itemRow.createEl("button", {
              text: "✕",
              cls: "bpm-btn-icon",
            });
            removeItemBtn.addEventListener("click", () => {
              this.setPairs[index].listValues.splice(vi, 1);
              if (this.setPairs[index].listValues.length === 0) {
                this.setPairs[index].listValues.push("");
              }
              renderList();
            });
          });
          const addItemBtn = listEditor.createEl("button", {
            text: "+ Add item",
            cls: "bpm-btn bpm-btn-add",
          });
          addItemBtn.addEventListener("click", () => {
            this.setPairs[index].listValues.push("");
            renderList();
          });
        };

        renderList();
        break;
      }
      case "date": {
        const input = container.createEl("input", { type: "date" });
        input.value = pair.stringValue;
        input.addEventListener("input", () => {
          this.setPairs[index].stringValue = input.value;
        });
        break;
      }
      case "datetime": {
        const input = container.createEl("input", { type: "datetime-local" });
        input.value = pair.stringValue;
        input.addEventListener("input", () => {
          this.setPairs[index].stringValue = input.value;
        });
        break;
      }
      case "object": {
        const textarea = container.createEl("textarea", {
          cls: "bpm-object-editor",
          placeholder: '{ "key": "value" }',
        });
        textarea.value = pair.objectValue;
        textarea.rows = 4;
        textarea.addEventListener("input", () => {
          this.setPairs[index].objectValue = textarea.value;
        });
        break;
      }
    }
  }

  private renderTransformSection(container: HTMLElement): void {
    this.renderCollapsibleSection(
      container,
      "Transform (JavaScript)",
      (body) => {
        body.createEl("p", {
          cls: "bpm-hint",
          text: "Function body: receives `properties` (object), must return the modified object.",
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
      true,
    );
  }

  private renderOrderingSection(container: HTMLElement): void {
    if (this.propertyOrder.length === 0) {
      container.createEl("p", {
        cls: "bpm-hint",
        text: 'Click "Analyze" in the Filter section to load the property order from matched files.',
      });
      return;
    }

    this.renderCollapsibleSection(
      container,
      `Property Order (${this.propertyOrder.length})`,
      (body) => {
        body.createEl("p", {
          cls: "bpm-hint",
          text: "Drag properties or use the arrow buttons to reorder. Properties not present in a file will be skipped for that file.",
        });

        const listEl = body.createDiv({ cls: "bpm-order-list" });
        let dragSourceIndex = -1;

        const getItemIndex = (el: HTMLElement): number => {
          const items = Array.from(listEl.children) as HTMLElement[];
          return items.indexOf(el);
        };

        const updateIndices = () => {
          const items = Array.from(listEl.children) as HTMLElement[];
          items.forEach((item, i) => {
            const indexEl = item.querySelector(
              ".bpm-order-item-index",
            ) as HTMLElement;
            if (indexEl) indexEl.setText(`${i + 1}`);
          });
        };

        const updateButtonStates = () => {
          const items = Array.from(listEl.children) as HTMLElement[];
          const last = items.length - 1;
          items.forEach((item, i) => {
            const buttons = item.querySelectorAll(
              ".bpm-btn-icon-move",
            ) as NodeListOf<HTMLButtonElement>;
            // 0=top, 1=up, 2=down, 3=bottom
            if (buttons[0]) buttons[0].disabled = i === 0;
            if (buttons[1]) buttons[1].disabled = i === 0;
            if (buttons[2]) buttons[2].disabled = i === last;
            if (buttons[3]) buttons[3].disabled = i === last;
          });
        };

        const moveItem = (fromIndex: number, toIndex: number) => {
          if (fromIndex === toIndex) return;
          if (fromIndex < 0 || toIndex < 0) return;
          if (
            fromIndex >= this.propertyOrder.length ||
            toIndex >= this.propertyOrder.length
          )
            return;

          // Update data
          const [moved] = this.propertyOrder.splice(fromIndex, 1);
          this.propertyOrder.splice(toIndex, 0, moved);

          // Update DOM in-place
          const items = Array.from(listEl.children) as HTMLElement[];
          const movedEl = items[fromIndex];
          if (toIndex >= items.length - 1) {
            listEl.appendChild(movedEl);
          } else {
            const refEl =
              fromIndex < toIndex ? items[toIndex + 1] : items[toIndex];
            listEl.insertBefore(movedEl, refEl);
          }

          updateIndices();
          updateButtonStates();
        };

        const createItem = (key: string, index: number): HTMLElement => {
          const item = createDiv({ cls: "bpm-order-item" });
          item.draggable = true;

          item.createSpan({ cls: "bpm-order-item-drag-handle", text: "⠿" });
          item.createSpan({
            cls: "bpm-order-item-index",
            text: `${index + 1}`,
          });
          item.createSpan({ cls: "bpm-order-item-label", text: key });

          const actions = item.createDiv({ cls: "bpm-order-item-actions" });

          const topBtn = actions.createEl("button", {
            text: "⇈",
            cls: "bpm-btn-icon-move",
            attr: { title: "Move to top" },
          });
          topBtn.disabled = index === 0;
          topBtn.addEventListener("click", () => {
            moveItem(getItemIndex(item), 0);
          });

          const upBtn = actions.createEl("button", {
            text: "↑",
            cls: "bpm-btn-icon-move",
            attr: { title: "Move up" },
          });
          upBtn.disabled = index === 0;
          upBtn.addEventListener("click", () => {
            const i = getItemIndex(item);
            moveItem(i, i - 1);
          });

          const downBtn = actions.createEl("button", {
            text: "↓",
            cls: "bpm-btn-icon-move",
            attr: { title: "Move down" },
          });
          downBtn.disabled = index === this.propertyOrder.length - 1;
          downBtn.addEventListener("click", () => {
            const i = getItemIndex(item);
            moveItem(i, i + 1);
          });

          const bottomBtn = actions.createEl("button", {
            text: "⇊",
            cls: "bpm-btn-icon-move",
            attr: { title: "Move to bottom" },
          });
          bottomBtn.disabled = index === this.propertyOrder.length - 1;
          bottomBtn.addEventListener("click", () => {
            moveItem(getItemIndex(item), this.propertyOrder.length - 1);
          });

          // Drag and drop
          item.addEventListener("dragstart", (e) => {
            dragSourceIndex = getItemIndex(item);
            item.addClass("bpm-order-item-dragging");
            if (e.dataTransfer) {
              e.dataTransfer.effectAllowed = "move";
              e.dataTransfer.setData("text/plain", "");
            }
          });

          item.addEventListener("dragend", () => {
            item.removeClass("bpm-order-item-dragging");
            listEl
              .querySelectorAll(".bpm-order-item-drag-over")
              .forEach((el) => {
                el.removeClass("bpm-order-item-drag-over");
              });
            dragSourceIndex = -1;
          });

          item.addEventListener("dragover", (e) => {
            e.preventDefault();
            if (e.dataTransfer) e.dataTransfer.dropEffect = "move";
            const targetIndex = getItemIndex(item);
            if (targetIndex !== dragSourceIndex) {
              item.addClass("bpm-order-item-drag-over");
            }
          });

          item.addEventListener("dragleave", () => {
            item.removeClass("bpm-order-item-drag-over");
          });

          item.addEventListener("drop", (e) => {
            e.preventDefault();
            item.removeClass("bpm-order-item-drag-over");
            const targetIndex = getItemIndex(item);
            if (dragSourceIndex >= 0 && dragSourceIndex !== targetIndex) {
              moveItem(dragSourceIndex, targetIndex);
              dragSourceIndex = targetIndex;
            }
          });

          return item;
        };

        this.propertyOrder.forEach((key, index) => {
          listEl.appendChild(createItem(key, index));
        });
      },
    );
  }

  private renderOrderActions(container: HTMLElement): void {
    if (this.propertyOrder.length === 0) return;

    const actionsEl = container.createDiv({ cls: "bpm-actions" });

    const previewBtn = actionsEl.createEl("button", {
      text: "Preview",
      cls: "bpm-btn",
    });
    previewBtn.addEventListener("click", () => void this.runOrderPreview());

    const applyBtn = actionsEl.createEl("button", {
      text: "Apply",
      cls: "bpm-btn bpm-btn-cta",
    });
    applyBtn.addEventListener("click", () => void this.runOrderApply());
  }

  private async runOrderPreview(): Promise<void> {
    try {
      const result = await executeReorder(
        this.app,
        this.orderFiles,
        this.propertyOrder,
      );
      const commandCount = result.macroCommand.getCommands().length;

      if (commandCount === 0) {
        new Notice(
          "No files need reordering — all already match the desired order.",
        );
      } else {
        new Notice(`${commandCount} file(s) would be reordered.`);
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      new Notice(`Preview failed: ${message}`);
    }
  }

  private async runOrderApply(): Promise<void> {
    try {
      const result = await executeReorder(
        this.app,
        this.orderFiles,
        this.propertyOrder,
      );

      if (result.macroCommand.isEmpty()) {
        new Notice("No files need reordering.");
        return;
      }

      const { propertyConcurrency } = this.settingsStore.currentSettings;
      const commands = result.macroCommand.getCommands();

      const progressModal = new ProgressModal(
        this.app,
        commands.length,
        "Reordering properties",
      );
      this.forceClose();
      progressModal.open();

      const { executed, errors: execErrors } =
        await executeCommandsConcurrently(
          commands,
          propertyConcurrency,
          (completed) => progressModal.updateProgress(completed),
        );

      if (executed.length === 0) {
        progressModal.showError("No changes applied — all operations failed.");
        return;
      }

      const executedMacro = MacroCommand.fromExecuted(executed);
      this.commandManager.registerExecutedCommand(executedMacro);

      const runId = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
      this.historyStore.add({
        type: "reorder",
        id: runId,
        timestamp: new Date(),
        scope: this.operationScope,
        scopePath: this.folderPath,
        includeSubfolders: this.includeSubfolders,
        fileCount: result.fileCount,
        reorderedFileCount: executed.length,
        macroCommand: executedMacro,
        undone: false,
      });

      progressModal.showComplete(executed.length, execErrors.length);

      new Notice(`Reordered properties in ${executed.length} file(s).`);

      if (execErrors.length > 0) {
        new Notice(`${execErrors.length} file(s) had errors and were skipped.`);
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      new Notice(`Apply failed: ${message}`);
    }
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

  private buildCollectOptions() {
    return {
      scope: this.operationScope,
      scopePath: this.folderPath,
      includeSubfolders: this.includeSubfolders,
      filter: this.filter,
    };
  }

  private buildOperations(): Operation[] {
    const ops: Operation[] = [];

    for (const entry of this.deleteKeys) {
      const trimmed = entry.key.trim();
      if (trimmed) {
        ops.push({
          type: "delete",
          key: trimmed,
          deleteMode: entry.deleteMode,
          valuesToRemove: entry.valuesToRemove.filter((v) => v.trim() !== ""),
        });
      }
    }

    for (const pair of this.setPairs) {
      const trimmedKey = pair.key.trim();
      if (!trimmedKey) continue;

      let value: unknown;
      switch (pair.valueType) {
        case "string":
        case "date":
        case "datetime":
          value = pair.stringValue;
          break;
        case "number":
          value = pair.numberValue === "" ? 0 : Number(pair.numberValue);
          break;
        case "boolean":
          value = pair.booleanValue;
          break;
        case "list":
          value = pair.listValues.filter((v) => v.trim() !== "");
          break;
        case "object":
          try {
            value = JSON.parse(pair.objectValue);
          } catch {
            new Notice(`Invalid JSON for property "${trimmedKey}". Skipping.`);
            continue;
          }
          break;
      }

      ops.push({
        type: "set",
        key: trimmedKey,
        value,
        valueType: pair.valueType,
        listMode: pair.listMode,
      });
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
        ...this.buildCollectOptions(),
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
        ...this.buildCollectOptions(),
        operations,
      });

      if (result.macroCommand.isEmpty()) {
        new Notice("No changes to apply.");
        return;
      }

      const { propertyConcurrency } = this.settingsStore.currentSettings;
      const commands = result.macroCommand.getCommands();

      const progressModal = new ProgressModal(
        this.app,
        commands.length,
        "Applying changes",
      );
      this.forceClose();
      progressModal.open();

      const { executed, errors: execErrors } =
        await executeCommandsConcurrently(
          commands,
          propertyConcurrency,
          (completed, total) => progressModal.updateProgress(completed),
        );

      if (executed.length === 0) {
        progressModal.showError("No changes applied — all operations failed.");
        return;
      }

      const executedMacro = MacroCommand.fromExecuted(executed);
      this.commandManager.registerExecutedCommand(executedMacro);

      const runId = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
      this.historyStore.add({
        type: "properties",
        id: runId,
        timestamp: new Date(),
        scope: this.operationScope,
        scopePath: this.folderPath,
        includeSubfolders: this.includeSubfolders,
        fileCount: result.fileCount,
        diffs: result.diffs,
        macroCommand: executedMacro,
        undone: false,
      });

      const totalErrors = result.errors.length + execErrors.length;
      progressModal.showComplete(executed.length, totalErrors);

      console.log(
        `[BPM] Batch property edit complete: ${executed.length} succeeded, ${totalErrors} failed, ${result.diffs.length} files changed`,
      );

      new DiffModal(this.app, result.diffs, "Applied Changes").open();
      new Notice(`Applied changes to ${result.diffs.length} file(s).`);

      if (totalErrors > 0) {
        new Notice(`${totalErrors} file(s) had errors and were skipped.`);
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      new Notice(`Apply failed: ${message}`);
    }
  }

  private async runDeleteFiles(): Promise<void> {
    if (this.matchedFiles.length === 0) {
      new Notice("No files to delete.");
      return;
    }

    const macro = buildDeleteCommands(this.app, this.matchedFiles);
    const { deletionConcurrency } = this.settingsStore.currentSettings;
    const commands = macro.getCommands();

    const progressModal = new ProgressModal(
      this.app,
      commands.length,
      "Deleting files",
    );
    this.forceClose();
    progressModal.open();

    const { executed, errors } = await executeCommandsConcurrently(
      commands,
      deletionConcurrency,
      (completed, total) => progressModal.updateProgress(completed),
    );

    if (executed.length === 0) {
      progressModal.showError("No files were deleted.");
      return;
    }

    const executedMacro = new MacroCommand(executed);
    this.commandManager.registerExecutedCommand(executedMacro);

    const deletedPaths = this.matchedFiles
      .slice(0, executed.length)
      .map((f) => f.path);
    const runId = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    this.historyStore.add({
      type: "deleteFiles",
      id: runId,
      timestamp: new Date(),
      scope: this.operationScope,
      scopePath: this.folderPath,
      includeSubfolders: this.includeSubfolders,
      fileCount: this.matchedFiles.length,
      deletedFilePaths: deletedPaths,
      macroCommand: executedMacro,
      undone: false,
    });

    progressModal.showComplete(executed.length, errors.length);

    console.log(
      `[BPM] Batch file deletion complete: ${executed.length} deleted, ${errors.length} failed`,
    );

    new Notice(
      `Deleted ${executed.length} file(s).${errors.length > 0 ? ` ${errors.length} file(s) had errors.` : ""}`,
    );
  }
}
