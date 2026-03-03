import { Modal, Notice, Platform } from "obsidian";
import type { App, TFile } from "obsidian";
import type {
  OperationScope,
  FileFilter,
  DeleteMode,
  PropertyAction,
  MinimizedBatchModalState,
  SetPairState,
  ContentReplacePair,
  ContentDiff,
  ModalMode,
} from "../../types";
import {
  EMPTY_FILTER,
  createDefaultSetPair,
  createDefaultContentReplacePair,
} from "../../types";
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
import { MinimizedBatchModalManager } from "../../core/minimized-modal-manager";
import type {
  FormFillerResult,
  ScopeResult,
  OrderResult,
  ContentReplaceResult,
} from "../../core/ai";
import { VALUE_TYPE_CONFIG } from "../../core/value-type-config";
import { DiffModal } from "./diff-modal";
import { SetPropertyModal } from "./set-property-modal";
import {
  buildCollectOptions,
  buildOperations,
} from "../../core/operation-builder";
import { executeWithProgress } from "../../core/execution-orchestrator";
import {
  renderScopeSection,
  renderFilterSection,
} from "../widgets/scope-section";
import { renderAnalysisPanel } from "../widgets/analysis-panel";
import type { AnalysisPanelRefs } from "../widgets/analysis-panel";
import { renderEditPropertiesSection } from "../widgets/edit-properties-section";
import { TransformPropertyModal } from "./transform-property-modal";
import { JSONFillModal } from "./json-fill-modal";
import { SavePresetModal } from "./save-preset-modal";
import { LoadPresetModal } from "./load-preset-modal";
import {
  renderDeleteFilesSection,
  renderDeleteFilesActions,
} from "../widgets/delete-files-section";
import {
  renderOrderingSection,
  renderOrderActions,
} from "../widgets/ordering-section";
import { renderContentReplaceSection } from "../widgets/content-replace-section";
import { renderAISection } from "../widgets/ai-section";
import type {
  BatchPreset,
  NotesManipulatorSettings,
} from "../../types/settings";

export class BatchOperationModal extends Modal {
  private folderPath: string;
  private commandManager: CommandManager;
  private historyStore: HistoryStore;
  private settingsStore: SettingsStore;

  private mode: ModalMode = "properties";
  private includeSubfolders = true;
  private filter: FileFilter = { ...EMPTY_FILTER };

  private propertyActions = new Map<string, PropertyAction>();
  private setPairs: SetPairState[] = [createDefaultSetPair()];
  private contentReplacePairs: ContentReplacePair[] = [
    createDefaultContentReplacePair(),
  ];

  private analysisResult: AnalysisResult | null = null;
  private analysisPanelEl: HTMLElement | null = null;
  private analysisPanelRefs: AnalysisPanelRefs | null = null;

  private matchedFiles: TFile[] = [];
  private deleteConfirmActive = false;

  private propertyOrder: string[] = [];
  private orderFiles: TFile[] = [];

  private aiPromptText = "";
  private selectedPromptIds = new Set<string>();

  private pendingRestoreState: MinimizedBatchModalState | null = null;
  private isClosingForReal = false;

  private collapsedSections = new Map<string, boolean>();
  private debounceTimer: ReturnType<typeof setTimeout> | null = null;
  private isRendering = false;
  private undoBtnEl: HTMLButtonElement | null = null;
  private redoBtnEl: HTMLButtonElement | null = null;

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
      this.restoreFromState(this.pendingRestoreState);
      this.pendingRestoreState = null;
    }
    this.commitCurrentState();
    this.render();

    if (
      !this.analysisResult &&
      (this.hasScopePath || this.mode === "orderProperties")
    ) {
      void this.runAnalysis();
    }

    this.modalEl.addEventListener(
      "keydown",
      (e: KeyboardEvent) => {
        const mod = Platform.isMacOS ? e.metaKey : e.ctrlKey;
        if (!mod || e.key.toLowerCase() !== "z") return;

        e.preventDefault();
        e.stopPropagation();

        if (e.shiftKey) {
          this.redoForm();
        } else {
          this.undoForm();
        }
      },
      true,
    );

    // Flush debounced snapshot when focus leaves any input/textarea.
    // Guarded by isRendering to prevent contentEl.empty() from
    // triggering spurious commits when it destroys focused inputs.
    this.modalEl.addEventListener("focusout", () => {
      if (!this.isRendering) {
        this.flushDebouncedCommit();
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

  // ── Header ──────────────────────────────────────────────────────────

  private renderHeader(container: HTMLElement): void {
    const header = container.createDiv({ cls: "bpm-modal-header" });
    header.createEl("h2", { text: "Batch Operations" });

    const controls = header.createDiv({ cls: "bpm-modal-header-controls" });

    const saveBtn = controls.createEl("button", {
      text: "Save",
      cls: "bpm-btn",
      attr: { title: "Save current form as a preset" },
    });
    saveBtn.addEventListener("click", () => this.openSavePresetModal());

    const loadBtn = controls.createEl("button", {
      text: "Load",
      cls: "bpm-btn",
      attr: { title: "Load a saved preset" },
    });
    loadBtn.addEventListener("click", () => this.openLoadPresetModal());

    const jsonBtn = controls.createEl("button", {
      text: "JSON",
      cls: "bpm-btn",
      attr: { title: "Fill form from JSON" },
    });
    jsonBtn.addEventListener("click", () => {
      new JSONFillModal(
        this.app,
        this.mode,
        this.folderPath,
        this.includeSubfolders,
        this.propertyOrder,
        (result, resultType) => {
          this.pushSnapshot();
          if (resultType === "scope") {
            this.applyScopeResult(result as ScopeResult);
          } else if (resultType === "contentReplace") {
            this.applyContentReplaceResult(result as ContentReplaceResult);
          } else if (this.mode === "orderProperties") {
            this.applyOrderResult(result as OrderResult);
          } else {
            this.applyFormResult(result as FormFillerResult);
          }
          void this.runAnalysis();
        },
      ).open();
    });

    this.undoBtnEl = controls.createEl("button", {
      text: "↩",
      cls: "bpm-btn bpm-btn-icon",
      attr: { title: `Undo (${Platform.isMacOS ? "⌘" : "Ctrl"}+Z)` },
    });
    this.undoBtnEl.disabled = !MinimizedBatchModalManager.canUndo();
    this.undoBtnEl.addEventListener("click", () => this.undoForm());

    this.redoBtnEl = controls.createEl("button", {
      text: "↪",
      cls: "bpm-btn bpm-btn-icon",
      attr: { title: `Redo (${Platform.isMacOS ? "⌘" : "Ctrl"}+Shift+Z)` },
    });
    this.redoBtnEl.disabled = !MinimizedBatchModalManager.canRedo();
    this.redoBtnEl.addEventListener("click", () => this.redoForm());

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
  }
  // ── Tab Bar ─────────────────────────────────────────────────────────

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
        if (!this.analysisResult) {
          void this.runAnalysis();
        }
      }
    });

    const contentTab = tabBar.createEl("button", {
      text: "Edit Content",
      cls: `bpm-tab ${this.mode === "editContent" ? "bpm-tab-active" : ""}`,
    });
    contentTab.addEventListener("click", () => {
      if (this.mode !== "editContent") {
        this.mode = "editContent";
        this.deleteConfirmActive = false;
        this.render();
      }
    });
  }

  // ── Analyze Button ──────────────────────────────────────────────────

  private renderAnalyzeButton(container: HTMLElement): void {
    const wrapper = container.createDiv({ cls: "bpm-analyze-btn-wrapper" });
    const analyzeBtn = wrapper.createEl("button", {
      text: "Analyze",
      cls: "bpm-btn bpm-btn-cta bpm-btn-analyze-prominent",
    });
    analyzeBtn.addEventListener("click", () => void this.runAnalysis());
  }

  // ── Actions (Edit Properties mode) ──────────────────────────────────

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

  // ── Render (orchestration) ──────────────────────────────────────────

  private render(): void {
    this.isRendering = true;
    try {
      const { contentEl } = this;
      contentEl.empty();
      contentEl.addClass("bpm-modal");

      this.renderHeader(contentEl);
      renderAISection({
        app: this.app,
        container: contentEl,
        settingsStore: this.settingsStore,
        aiPromptText: this.aiPromptText,
        selectedPromptIds: this.selectedPromptIds,
        mode: this.mode,
        folderPath: this.folderPath,
        includeSubfolders: this.includeSubfolders,
        collapsedSections: this.collapsedSections,
        onPromptTextChange: (text) => {
          this.aiPromptText = text;
        },
        onSelectedPromptsChange: () => {},
        onResult: (result, resultType) => {
          this.pushSnapshot();
          if (resultType === "scope") {
            this.applyScopeResult(result as ScopeResult);
          } else if (resultType === "contentReplace") {
            this.applyContentReplaceResult(result as ContentReplaceResult);
          } else {
            this.applyFormResult(result as FormFillerResult);
          }
          void this.runAnalysis();
        },
        debouncedSnapshot: () => this.debouncedSnapshot(),
      });

      this.renderTabBar(contentEl);
      renderScopeSection({
        container: contentEl,
        folderPath: this.folderPath,
        includeSubfolders: this.includeSubfolders,
        collapsedSections: this.collapsedSections,
        onScopeChange: (folderPath, includeSubfolders) => {
          this.folderPath = folderPath;
          this.includeSubfolders = includeSubfolders;
          this.clearAnalysis();
          this.debouncedSnapshot();
          if (this.mode === "orderProperties") {
            void this.runAnalysis();
          }
        },
      });
      renderFilterSection({
        container: contentEl,
        filter: this.filter,
        collapsedSections: this.collapsedSections,
        onFilterChange: (filter) => {
          this.filter = filter;
          this.clearAnalysis();
          this.debouncedSnapshot();
          if (this.mode === "orderProperties") {
            void this.runAnalysis();
          }
        },
      });
      this.renderAnalyzeButton(contentEl);
      this.analysisPanelEl = contentEl.createDiv({ cls: "bpm-analysis-panel" });
      this.renderAnalysisPanelContent();

      if (this.mode === "properties") {
        renderEditPropertiesSection({
          container: contentEl,
          setPairs: this.setPairs,
          collapsedSections: this.collapsedSections,
          onSetPairsChange: (setPairs) => {
            this.setPairs = setPairs;
          },
          pushSnapshot: () => this.pushSnapshot(),
          debouncedSnapshot: () => this.debouncedSnapshot(),
        });
        this.renderActions(contentEl);
      } else if (this.mode === "editContent") {
        renderContentReplaceSection({
          container: contentEl,
          contentReplacePairs: this.contentReplacePairs,
          collapsedSections: this.collapsedSections,
          onContentReplacePairsChange: (pairs) => {
            this.contentReplacePairs = pairs;
          },
          pushSnapshot: () => this.pushSnapshot(),
          debouncedSnapshot: () => this.debouncedSnapshot(),
        });
        this.renderActions(contentEl);
      } else if (this.mode === "orderProperties") {
        renderOrderingSection({
          container: contentEl,
          propertyOrder: this.propertyOrder,
          collapsedSections: this.collapsedSections,
        });
        renderOrderActions({
          container: contentEl,
          hasItems: this.propertyOrder.length > 0,
          onPreview: () => void this.runOrderPreview(),
          onApply: () => void this.runOrderApply(),
        });
      } else {
        const deleteOptions = {
          app: this.app,
          container: contentEl,
          matchedFiles: this.matchedFiles,
          deleteConfirmActive: this.deleteConfirmActive,
          collapsedSections: this.collapsedSections,
          fileListPageSize: this.settingsStore.currentSettings.fileListPageSize,
          hoverParent: this.containerEl,
          onConfirmToggle: (active: boolean) => {
            this.deleteConfirmActive = active;
            this.render();
          },
          onDelete: () => void this.runDeleteFiles(),
        };
        renderDeleteFilesSection(deleteOptions);
        renderDeleteFilesActions(deleteOptions);
      }
    } finally {
      this.isRendering = false;
    }
  }

  // ── Analysis Panel ──────────────────────────────────────────────────

  private renderAnalysisPanelContent(): void {
    if (!this.analysisPanelEl) return;
    this.analysisPanelEl.empty();

    this.analysisPanelRefs = renderAnalysisPanel({
      app: this.app,
      container: this.analysisPanelEl,
      analysisResult: this.analysisResult,
      matchedFiles: this.matchedFiles,
      mode: this.mode,
      propertyActions: this.propertyActions,
      collapsedSections: this.collapsedSections,
      fileListPageSize: this.settingsStore.currentSettings.fileListPageSize,
      valueDistributionPageSize:
        this.settingsStore.currentSettings.valueDistributionPageSize,
      hoverParent: this.containerEl,
      onPropertyAction: (key, action) => {
        this.pushSnapshot();
        if (action) {
          this.propertyActions.set(key, action);
        } else {
          this.propertyActions.delete(key);
        }
        this.analysisPanelRefs?.rerenderRows();
      },
      onOpenSetModal: (key, existingSetAction) => {
        new SetPropertyModal(this.app, key, existingSetAction, (action) => {
          this.pushSnapshot();
          this.propertyActions.set(key, action);
          this.analysisPanelRefs?.rerenderRows();
        }).open();
      },
      onOpenTransformModal: (key, currentExpression) => {
        new TransformPropertyModal(
          this.app,
          key,
          currentExpression,
          (expression) => {
            this.pushSnapshot();
            this.propertyActions.set(key, { type: "transform", expression });
            this.analysisPanelRefs?.rerenderRows();
          },
        ).open();
      },
    });
  }

  // ── Computed Getters ────────────────────────────────────────────────

  private get operationScope(): OperationScope {
    const trimmed = this.folderPath.trim();
    return trimmed && trimmed !== "/" ? "folder" : "vault";
  }

  private get hasScopePath(): boolean {
    const trimmed = this.folderPath.trim();
    return trimmed !== "" && trimmed !== "/";
  }

  private get isScopeOnlyMode(): boolean {
    return this.mode === "deleteFiles" || this.mode === "orderProperties";
  }

  // ── State Management ────────────────────────────────────────────────

  private clearAllFields(): void {
    this.folderPath = "";
    this.includeSubfolders = true;
    this.filter = { ...EMPTY_FILTER };
    this.propertyActions.clear();
    this.setPairs = [createDefaultSetPair()];
    this.contentReplacePairs = [createDefaultContentReplacePair()];
    this.analysisResult = null;
    this.matchedFiles = [];
    this.deleteConfirmActive = false;
    this.propertyOrder = [];
    this.orderFiles = [];
    this.aiPromptText = "";
    this.selectedPromptIds.clear();
  }

  private minimize(): void {
    const state = this.extractState();
    MinimizedBatchModalManager.saveState(state);
    this.isClosingForReal = true;
    new Notice("Modal minimized — restore via command palette");
    this.close();
  }

  private extractState(): MinimizedBatchModalState {
    const propertyActions = [...this.propertyActions.entries()].map(
      ([key, action]) => ({
        key,
        action: structuredClone(action),
      }),
    );

    return {
      mode: this.mode,
      folderPath: this.folderPath,
      includeSubfolders: this.includeSubfolders,
      filter: { ...this.filter },
      propertyActions,
      setPairs: this.setPairs.map((sp) => structuredClone(sp)),
      contentReplacePairs: this.contentReplacePairs.map((p) =>
        structuredClone(p),
      ),
      aiPromptText: this.aiPromptText,
      selectedPromptIds: [...this.selectedPromptIds],
    };
  }

  private restoreFromState(state: MinimizedBatchModalState): void {
    this.mode = state.mode;
    this.folderPath = state.folderPath;
    this.includeSubfolders = state.includeSubfolders;
    this.filter = { ...state.filter };

    this.propertyActions.clear();
    if (state.propertyActions) {
      for (const entry of state.propertyActions) {
        this.propertyActions.set(entry.key, structuredClone(entry.action));
      }
    } else if (state.deleteKeys) {
      // Backward compat: migrate old deleteKeys to propertyActions
      for (const dk of state.deleteKeys) {
        if (dk.key.trim()) {
          this.propertyActions.set(dk.key, {
            type: "delete",
            deleteMode: dk.deleteMode as DeleteMode,
            valuesToRemove: [...dk.valuesToRemove],
          });
        }
      }
    }

    this.setPairs = state.setPairs.map((sp) => structuredClone(sp));
    this.contentReplacePairs = state.contentReplacePairs
      ? state.contentReplacePairs.map((p) => structuredClone(p))
      : [createDefaultContentReplacePair()];
    this.aiPromptText = state.aiPromptText ?? "";
    this.selectedPromptIds = new Set(state.selectedPromptIds ?? []);
  }

  // ── Presets ─────────────────────────────────────────────────────────

  private getPresetsKey(): keyof Pick<
    NotesManipulatorSettings,
    | "editPropertiesPresets"
    | "deleteFilesPresets"
    | "orderPropertiesPresets"
    | "editContentPresets"
  > {
    switch (this.mode) {
      case "properties":
        return "editPropertiesPresets";
      case "editContent":
        return "editContentPresets";
      case "deleteFiles":
        return "deleteFilesPresets";
      case "orderProperties":
        return "orderPropertiesPresets";
    }
  }

  private getPresetsForCurrentMode(): BatchPreset[] {
    return this.settingsStore.currentSettings[this.getPresetsKey()];
  }

  private openSavePresetModal(): void {
    const existingPresets = this.getPresetsForCurrentMode();
    new SavePresetModal(this.app, existingPresets, (name, overridePresetId) => {
      void this.savePreset(name, overridePresetId);
    }).open();
  }

  private openLoadPresetModal(): void {
    const presets = this.getPresetsForCurrentMode();
    new LoadPresetModal(this.app, presets, {
      onLoad: (preset) => this.loadPreset(preset),
      onRename: (presetId, newName) =>
        void this.renamePreset(presetId, newName),
      onDelete: (presetId) => void this.deletePreset(presetId),
    }).open();
  }

  private async savePreset(
    name: string,
    overridePresetId: string | null,
  ): Promise<void> {
    const key = this.getPresetsKey();
    const state = this.extractState();
    const now = Date.now();

    const preset: BatchPreset = {
      id: overridePresetId ?? crypto.randomUUID(),
      name,
      mode: this.mode,
      folderPath: state.folderPath,
      includeSubfolders: state.includeSubfolders,
      filter: { ...state.filter },
      propertyActions: state.propertyActions,
      setPairs: state.setPairs,
      propertyOrder:
        this.mode === "orderProperties" ? [...this.propertyOrder] : undefined,
      contentReplacePairs: state.contentReplacePairs,
      createdAt: now,
      updatedAt: overridePresetId ? now : undefined,
    };

    const currentPresets = this.getPresetsForCurrentMode();

    let updatedPresets: BatchPreset[];
    if (overridePresetId) {
      updatedPresets = currentPresets.map((p) =>
        p.id === overridePresetId
          ? { ...preset, createdAt: p.createdAt, updatedAt: now }
          : p,
      );
    } else {
      updatedPresets = [...currentPresets, preset];
    }

    await this.settingsStore.updateProperty(key, updatedPresets);
    new Notice(`Preset "${name}" saved`);
  }

  private loadPreset(preset: BatchPreset): void {
    this.pushSnapshot();

    this.folderPath = preset.folderPath;
    this.includeSubfolders = preset.includeSubfolders;
    this.filter = { ...preset.filter };

    this.propertyActions.clear();
    if (preset.propertyActions) {
      for (const entry of preset.propertyActions as Array<{
        key: string;
        action: PropertyAction;
      }>) {
        this.propertyActions.set(entry.key, structuredClone(entry.action));
      }
    }

    this.setPairs = preset.setPairs
      ? (preset.setPairs as SetPairState[]).map((sp) => structuredClone(sp))
      : [createDefaultSetPair()];

    this.contentReplacePairs = preset.contentReplacePairs
      ? (preset.contentReplacePairs as ContentReplacePair[]).map((p) =>
          structuredClone(p),
        )
      : [createDefaultContentReplacePair()];

    if (preset.propertyOrder) {
      this.propertyOrder = [...preset.propertyOrder];
    }

    this.analysisResult = null;
    this.matchedFiles = [];
    this.orderFiles = [];

    this.render();
    void this.runAnalysis();
  }

  private async renamePreset(presetId: string, newName: string): Promise<void> {
    const key = this.getPresetsKey();
    const currentPresets = this.getPresetsForCurrentMode();
    const updatedPresets = currentPresets.map((p) =>
      p.id === presetId ? { ...p, name: newName } : p,
    );
    await this.settingsStore.updateProperty(key, updatedPresets);
  }

  private async deletePreset(presetId: string): Promise<void> {
    const key = this.getPresetsKey();
    const currentPresets = this.getPresetsForCurrentMode();
    const updatedPresets = currentPresets.filter((p) => p.id !== presetId);
    await this.settingsStore.updateProperty(key, updatedPresets);
  }

  // ── Undo / Redo ─────────────────────────────────────────────────────

  private commitCurrentState(): void {
    MinimizedBatchModalManager.commitState(this.extractState());
    this.updateUndoRedoButtons();
  }

  /** Immediate commit — used for discrete actions (buttons, selects, etc.). */
  private pushSnapshot(): void {
    this.flushDebouncedCommit();
    this.commitCurrentState();
  }

  /** Debounced commit — used for text input (typing). Commits after 500ms idle. */
  private debouncedSnapshot(): void {
    if (this.debounceTimer) clearTimeout(this.debounceTimer);
    this.debounceTimer = setTimeout(() => {
      this.debounceTimer = null;
      this.commitCurrentState();
    }, 500);
  }

  private flushDebouncedCommit(): void {
    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer);
      this.debounceTimer = null;
      this.commitCurrentState();
    }
  }

  private updateUndoRedoButtons(): void {
    if (this.undoBtnEl)
      this.undoBtnEl.disabled = !MinimizedBatchModalManager.canUndo();
    if (this.redoBtnEl)
      this.redoBtnEl.disabled = !MinimizedBatchModalManager.canRedo();
  }

  private undoForm(): void {
    this.flushDebouncedCommit();
    this.commitCurrentState();
    const previous = MinimizedBatchModalManager.undo();
    if (!previous) return;
    this.restoreFromState(previous);
    this.render();
    this.updateUndoRedoButtons();
  }

  private redoForm(): void {
    const next = MinimizedBatchModalManager.redo();
    if (!next) return;
    this.restoreFromState(next);
    this.render();
    this.updateUndoRedoButtons();
  }

  // ── Result Handlers ─────────────────────────────────────────────────

  private applyScopeResult(result: ScopeResult): void {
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

  private applyOrderResult(result: OrderResult): void {
    this.folderPath = result.folderPath;
    this.includeSubfolders = result.includeSubfolders;
    this.filter = {
      filenameJs: result.filenameFilter,
      frontmatterJs: result.frontmatterFilter,
      contentJs: result.contentFilter,
    };

    this.propertyOrder = result.propertyOrder;
    this.analysisResult = null;
    this.matchedFiles = [];
    this.orderFiles = [];

    this.render();
  }

  private applyFormResult(result: FormFillerResult): void {
    this.folderPath = result.folderPath;
    this.includeSubfolders = result.includeSubfolders;
    this.filter = {
      filenameJs: result.filenameFilter,
      frontmatterJs: result.frontmatterFilter,
      contentJs: result.contentFilter,
    };

    // AI delete results → populate propertyActions
    this.propertyActions.clear();
    for (const dp of result.deleteProperties) {
      if (dp.key.trim()) {
        this.propertyActions.set(dp.key, {
          type: "delete",
          deleteMode: dp.deleteMode,
          valuesToRemove: dp.valuesToRemove.length > 0 ? dp.valuesToRemove : [],
        });
      }
    }

    // AI set results → populate setPairs (will be auto-migrated after analysis)
    this.setPairs =
      result.setProperties.length > 0
        ? result.setProperties.map((sp) => {
            const pair = createDefaultSetPair();
            pair.key = sp.key;
            if (sp.transformExpression) {
              pair.valueType = "transform";
              pair.transformExpression = sp.transformExpression;
            } else {
              pair.valueType = sp.valueType;
              pair.listMode = sp.listMode;
              VALUE_TYPE_CONFIG[sp.valueType].parseAI(sp.value, pair);
            }
            return pair;
          })
        : [createDefaultSetPair()];

    this.analysisResult = null;
    this.matchedFiles = [];

    this.render();
  }

  private applyContentReplaceResult(result: ContentReplaceResult): void {
    this.folderPath = result.folderPath;
    this.includeSubfolders = result.includeSubfolders;
    this.filter = {
      filenameJs: result.filenameFilter,
      frontmatterJs: result.frontmatterFilter,
      contentJs: result.contentFilter,
    };

    this.contentReplacePairs =
      result.contentReplacements.length > 0
        ? result.contentReplacements.map((cr) => ({
            find: cr.find,
            replace: cr.replace,
            isRegex: cr.isRegex,
          }))
        : [createDefaultContentReplacePair()];

    this.analysisResult = null;
    this.matchedFiles = [];

    this.render();
  }

  // ── Analysis ────────────────────────────────────────────────────────

  private async runAnalysis(): Promise<void> {
    const collectOptions = this.getCollectOptions();

    this.matchedFiles = await collectAndFilterFiles(this.app, collectOptions);
    this.analysisResult =
      this.mode === "editContent"
        ? null
        : await analyzeProperties(this.app, collectOptions);

    if (this.mode === "orderProperties") {
      const orderResult = await analyzePropertyOrder(this.app, collectOptions);
      this.orderFiles = orderResult.matchedFiles;

      if (this.propertyOrder.length > 0) {
        // Preserve existing order (e.g. from a loaded preset) and append
        // any newly discovered properties that aren't already in the list.
        const existing = new Set(this.propertyOrder);
        for (const key of orderResult.propertyOrder) {
          if (!existing.has(key)) {
            this.propertyOrder.push(key);
          }
        }
      } else {
        this.propertyOrder = orderResult.propertyOrder;
      }
    }

    // Properties mode post-analysis maintenance
    if (this.analysisResult && this.mode === "properties") {
      const analyzedKeys = new Set(
        this.analysisResult.properties.map((p) => p.key),
      );

      // Prune property actions for keys that no longer appear in analysis
      for (const key of this.propertyActions.keys()) {
        if (!analyzedKeys.has(key)) {
          this.propertyActions.delete(key);
        }
      }

      // Auto-migrate: setPairs whose key matches an analyzed property → propertyActions
      const remaining: SetPairState[] = [];
      for (const pair of this.setPairs) {
        if (
          pair.key.trim() &&
          analyzedKeys.has(pair.key.trim()) &&
          !this.propertyActions.has(pair.key.trim())
        ) {
          if (pair.valueType === "transform") {
            this.propertyActions.set(pair.key.trim(), {
              type: "transform",
              expression: pair.transformExpression,
            });
          } else {
            this.propertyActions.set(pair.key.trim(), {
              type: "set",
              valueType: pair.valueType,
              stringValue: pair.stringValue,
              numberValue: pair.numberValue,
              booleanValue: pair.booleanValue,
              listValues: [...pair.listValues],
              listMode: pair.listMode,
              objectValue: pair.objectValue,
              transformExpression: pair.transformExpression,
            });
          }
        } else {
          remaining.push(pair);
        }
      }
      if (remaining.length === 0) remaining.push(createDefaultSetPair());
      this.setPairs = remaining;
    }

    this.renderAnalysisPanelContent();

    this.render();
  }

  private clearAnalysis(): void {
    this.analysisResult = null;
    this.matchedFiles = [];
    this.propertyOrder = [];
    this.orderFiles = [];
    this.renderAnalysisPanelContent();
  }

  // ── Operation Building ──────────────────────────────────────────────

  private getCollectOptions() {
    return buildCollectOptions({
      folderPath: this.folderPath,
      includeSubfolders: this.includeSubfolders,
      filter: this.filter,
      propertyActions: this.propertyActions,
      setPairs: this.setPairs,
      contentReplacePairs: this.contentReplacePairs,
    });
  }

  private getOperations() {
    return buildOperations({
      folderPath: this.folderPath,
      includeSubfolders: this.includeSubfolders,
      filter: this.filter,
      propertyActions: this.propertyActions,
      setPairs: this.setPairs,
      contentReplacePairs: this.contentReplacePairs,
    });
  }

  // ── Execution ───────────────────────────────────────────────────────

  private async runPreview(): Promise<void> {
    const operations = this.getOperations();

    if (operations.length === 0) {
      new Notice("No operations defined.");
      return;
    }

    try {
      const result = await executeOperations(this.app, {
        ...this.getCollectOptions(),
        operations,
      });

      if (this.mode === "editContent") {
        if (result.contentDiffs.length === 0) {
          new Notice("No content changes would be made.");
        } else {
          const totalReplacements = result.contentDiffs.reduce(
            (sum, d) => sum + d.replacements,
            0,
          );
          new Notice(
            `Preview: ${result.contentDiffs.length} file(s) would be modified with ${totalReplacements} replacement(s).`,
          );
        }
      } else {
        new DiffModal(this.app, result.diffs, "Preview Changes").open();
      }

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
    const operations = this.getOperations();

    if (operations.length === 0) {
      new Notice("No operations defined.");
      return;
    }

    try {
      const result = await executeOperations(this.app, {
        ...this.getCollectOptions(),
        operations,
      });

      if (result.macroCommand.isEmpty()) {
        new Notice("No changes to apply.");
        return;
      }

      this.forceClose();

      if (this.mode === "editContent") {
        const contentDiffs: ContentDiff[] = result.contentDiffs;
        const { executedCount, errorCount } = await executeWithProgress(
          this.app,
          {
            commands: result.macroCommand.getCommands(),
            concurrency: this.settingsStore.currentSettings.propertyConcurrency,
            label: "Applying content replacements",
            buildHistoryRun: (executedMacro, _count, runId) => ({
              type: "contentReplace",
              id: runId,
              timestamp: new Date(),
              scope: this.operationScope,
              scopePath: this.folderPath,
              includeSubfolders: this.includeSubfolders,
              fileCount: result.fileCount,
              contentDiffs,
              macroCommand: executedMacro,
              undone: false,
            }),
          },
          this.commandManager,
          this.historyStore,
        );

        const totalErrors = result.errors.length + errorCount;
        console.log(
          `[BPM] Batch content replace complete: ${executedCount} succeeded, ${totalErrors} failed, ${contentDiffs.length} files changed`,
        );

        new Notice(
          `Applied content replacements to ${contentDiffs.length} file(s).`,
        );
      } else {
        const { executedCount, errorCount } = await executeWithProgress(
          this.app,
          {
            commands: result.macroCommand.getCommands(),
            concurrency: this.settingsStore.currentSettings.propertyConcurrency,
            label: "Applying changes",
            buildHistoryRun: (executedMacro, _count, runId) => ({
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
            }),
          },
          this.commandManager,
          this.historyStore,
        );

        const totalErrors = result.errors.length + errorCount;
        console.log(
          `[BPM] Batch property edit complete: ${executedCount} succeeded, ${totalErrors} failed, ${result.diffs.length} files changed`,
        );

        new DiffModal(this.app, result.diffs, "Applied Changes").open();
        new Notice(`Applied changes to ${result.diffs.length} file(s).`);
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
    const deletedPaths = this.matchedFiles.map((f) => f.path);

    this.forceClose();
    const { executedCount } = await executeWithProgress(
      this.app,
      {
        commands: macro.getCommands(),
        concurrency: this.settingsStore.currentSettings.deletionConcurrency,
        label: "Deleting files",
        buildHistoryRun: (executedMacro, count, runId) => ({
          type: "deleteFiles",
          id: runId,
          timestamp: new Date(),
          scope: this.operationScope,
          scopePath: this.folderPath,
          includeSubfolders: this.includeSubfolders,
          fileCount: this.matchedFiles.length,
          deletedFilePaths: deletedPaths.slice(0, count),
          macroCommand: executedMacro,
          undone: false,
        }),
      },
      this.commandManager,
      this.historyStore,
    );

    console.log(`[BPM] Batch file deletion complete: ${executedCount} deleted`);
    new Notice(`Deleted ${executedCount} file(s).`);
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

      this.forceClose();
      const { executedCount } = await executeWithProgress(
        this.app,
        {
          commands: result.macroCommand.getCommands(),
          concurrency: this.settingsStore.currentSettings.propertyConcurrency,
          label: "Reordering properties",
          buildHistoryRun: (executedMacro, _count, runId) => ({
            type: "reorder",
            id: runId,
            timestamp: new Date(),
            scope: this.operationScope,
            scopePath: this.folderPath,
            includeSubfolders: this.includeSubfolders,
            fileCount: result.fileCount,
            reorderedFileCount: executedCount,
            macroCommand: executedMacro,
            undone: false,
          }),
        },
        this.commandManager,
        this.historyStore,
      );

      new Notice(`Reordered properties in ${executedCount} file(s).`);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      new Notice(`Apply failed: ${message}`);
    }
  }
}
