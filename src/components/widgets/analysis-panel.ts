import { Menu } from "obsidian";
import type { App, TFile } from "obsidian";
import type { PropertyAction } from "../../types";
import { formatPropertyValue } from "../../core/property-analyzer";
import type { AnalysisResult } from "../../core/property-analyzer";
import type { ModalMode } from "../../types";
import { VALUE_TYPE_CONFIG } from "../../core/value-type-config";
import { PLUGIN_ID } from "../../constants";
import { renderCollapsibleSection } from "./collapsible-section";
import {
  renderPaginatedFileList,
  copyToClipboard,
} from "./paginated-file-list";
import { ValueDistributionModal } from "../modals/value-distribution-modal";

export interface AnalysisPanelOptions {
  app: App;
  container: HTMLElement;
  analysisResult: AnalysisResult | null;
  matchedFiles: TFile[];
  mode: ModalMode;
  propertyActions: Map<string, PropertyAction>;
  collapsedSections: Map<string, boolean>;
  fileListPageSize: number;
  valueDistributionPageSize: number;
  hoverParent: HTMLElement;
  onPropertyAction: (key: string, action: PropertyAction | null) => void;
  onOpenSetModal: (
    key: string,
    existingSetAction: (PropertyAction & { type: "set" }) | null,
  ) => void;
  onOpenTransformModal: (key: string, currentExpression: string | null) => void;
}

export interface AnalysisPanelRefs {
  rerenderRows: () => void;
}

export function renderAnalysisPanel(
  options: AnalysisPanelOptions,
): AnalysisPanelRefs {
  const {
    app,
    container,
    analysisResult,
    matchedFiles,
    mode,
    propertyActions,
    collapsedSections,
    fileListPageSize,
    valueDistributionPageSize,
    hoverParent,
    onPropertyAction,
    onOpenSetModal,
    onOpenTransformModal,
  } = options;

  let propertiesTbodyEl: HTMLElement | null = null;

  const renderRows = () => {
    if (!propertiesTbodyEl || !analysisResult) return;
    const tbody = propertiesTbodyEl;
    const isPropertiesMode = mode === "properties";

    tbody.empty();

    for (const stat of analysisResult.properties) {
      const action = propertyActions.get(stat.key);
      const row = tbody.createEl("tr");

      if (isPropertiesMode && action?.type === "delete") {
        row.addClass("bpm-prop-row-delete");
      }

      const keyCell = row.createEl("td", { cls: "bpm-prop-key bpm-copyable" });
      keyCell.setText(stat.key);
      keyCell.addEventListener("click", () => void copyToClipboard(stat.key));

      const filePct =
        analysisResult.matchedFileCount > 0
          ? ((stat.fileCount / analysisResult.matchedFileCount) * 100).toFixed(
              0,
            )
          : "0";
      const filesCell = row.createEl("td", {
        cls: "bpm-prop-count bpm-prop-files",
      });
      filesCell.createSpan({
        text: `${stat.fileCount} / ${analysisResult.matchedFileCount}`,
      });
      filesCell.createEl("br");
      filesCell.createSpan({
        text: `(${filePct}%)`,
        cls: "bpm-prop-files-pct",
      });

      if (isPropertiesMode) {
        const actionCell = row.createEl("td", { cls: "bpm-prop-action" });
        if (!action) {
          actionCell.setText("—");
          actionCell.addClass("bpm-prop-action-none");
        } else if (action.type === "delete") {
          actionCell.setText("Delete");
          actionCell.addClass("bpm-prop-action-delete");
        } else if (action.type === "transform") {
          actionCell.setText(`ƒ ${action.expression}`);
          actionCell.addClass("bpm-prop-action-transform");
        } else {
          actionCell.setText(`Set: ${formatSetActionPreview(action)}`);
          actionCell.addClass("bpm-prop-action-set");
        }

        row.addEventListener("contextmenu", (e) => {
          e.preventDefault();
          showPropertyContextMenu(
            e,
            stat.key,
            propertyActions,
            onPropertyAction,
            onOpenSetModal,
            onOpenTransformModal,
          );
        });
      }

      const valueCell = row.createEl("td", { cls: "bpm-prop-value" });
      if (stat.hasSharedValue) {
        const display = formatPropertyValue(stat.sharedValue);
        valueCell.setText(display);
        valueCell.addClass("bpm-prop-shared");
        valueCell.addClass("bpm-copyable");
        valueCell.addEventListener(
          "click",
          () => void copyToClipboard(display),
        );
      } else {
        valueCell.addClass("bpm-prop-varies");
        if (stat.valueDistribution && stat.valueDistribution.length > 0) {
          const mostCommon = stat.valueDistribution[0];
          const pct =
            stat.fileCount > 0
              ? ((mostCommon.count / stat.fileCount) * 100).toFixed(0)
              : "0";
          valueCell.setText(
            `${formatPropertyValue(mostCommon.value)} (${pct}%)`,
          );
          valueCell.addClass("bpm-prop-varies-clickable");
          valueCell.addEventListener("click", () => {
            new ValueDistributionModal(
              app,
              stat.key,
              stat.valueDistribution!,
              stat.fileCount,
              valueDistributionPageSize,
            ).open();
          });
        } else {
          valueCell.setText("(varies)");
        }
      }
    }
  };

  if (!analysisResult && matchedFiles.length === 0)
    return { rerenderRows: renderRows };

  const header = container.createDiv({ cls: "bpm-analysis-header" });
  if (analysisResult) {
    header.createSpan({
      text: `${analysisResult.matchedFileCount} / ${analysisResult.scopeFileCount} files matched`,
      cls: "bpm-analysis-count",
    });
  } else {
    header.createSpan({
      text: `${matchedFiles.length} files matched`,
      cls: "bpm-analysis-count",
    });
  }

  if (
    mode === "properties" ||
    mode === "orderProperties" ||
    mode === "editContent"
  ) {
    renderAnalysisFileList(
      container,
      matchedFiles,
      collapsedSections,
      app,
      fileListPageSize,
      hoverParent,
    );
  }
  if (analysisResult && mode !== "orderProperties" && mode !== "editContent") {
    renderAnalysisProperties(
      container,
      analysisResult,
      mode,
      collapsedSections,
      (el) => {
        propertiesTbodyEl = el;
      },
    );
    renderRows();
  }

  return { rerenderRows: renderRows };
}

function renderAnalysisFileList(
  container: HTMLElement,
  matchedFiles: TFile[],
  collapsedSections: Map<string, boolean>,
  app: App,
  pageSize: number,
  hoverParent: HTMLElement,
): void {
  if (matchedFiles.length === 0) return;

  const paths = matchedFiles.map((f) => f.path);
  renderCollapsibleSection(
    container,
    `Matched Files (${matchedFiles.length})`,
    collapsedSections,
    (body) => {
      renderPaginatedFileList({
        app,
        container: body,
        paths,
        pageSize,
        copyable: true,
        hoverSourceId: PLUGIN_ID,
        hoverParent,
      });
    },
    true,
  );
}

function renderAnalysisProperties(
  container: HTMLElement,
  result: AnalysisResult,
  mode: ModalMode,
  collapsedSections: Map<string, boolean>,
  onTbodyCreated: (tbody: HTMLElement) => void,
): void {
  if (result.properties.length === 0) {
    container.createEl("p", {
      text: "No frontmatter properties found in matched files.",
      cls: "bpm-hint",
    });
    return;
  }

  const isPropertiesMode = mode === "properties";

  renderCollapsibleSection(
    container,
    `Properties (${result.properties.length})`,
    collapsedSections,
    (body) => {
      if (isPropertiesMode) {
        body.createEl("p", {
          cls: "bpm-hint",
          text: "Right-click a property to delete it, set a value, transform it, or clear an action.",
        });
      }

      const table = body.createEl("table", { cls: "bpm-prop-table" });
      const thead = table.createEl("thead");
      const headerRow = thead.createEl("tr");
      headerRow.createEl("th", { text: "Property" });
      headerRow.createEl("th", { text: "Files", cls: "bpm-prop-th-files" });
      if (isPropertiesMode) {
        headerRow.createEl("th", { text: "Action" });
      }
      headerRow.createEl("th", { text: "Value" });

      onTbodyCreated(table.createEl("tbody"));
    },
    true,
  );
}

function formatSetActionPreview(
  action: PropertyAction & { type: "set" },
): string {
  return VALUE_TYPE_CONFIG[action.valueType].formatPreview(action);
}

function showPropertyContextMenu(
  event: MouseEvent,
  key: string,
  propertyActions: Map<string, PropertyAction>,
  onPropertyAction: (key: string, action: PropertyAction | null) => void,
  onOpenSetModal: (
    key: string,
    existingSetAction: (PropertyAction & { type: "set" }) | null,
  ) => void,
  onOpenTransformModal: (key: string, currentExpression: string | null) => void,
): void {
  const menu = new Menu();
  const currentAction = propertyActions.get(key);

  menu.addItem((item) => {
    item
      .setTitle("Delete property")
      .setIcon("trash-2")
      .onClick(() => {
        onPropertyAction(key, {
          type: "delete",
          deleteMode: "property",
          valuesToRemove: [],
        });
      });
  });

  menu.addItem((item) => {
    item
      .setTitle("Set value...")
      .setIcon("pencil")
      .onClick(() => {
        const existingSet =
          currentAction?.type === "set" ? currentAction : null;
        onOpenSetModal(key, existingSet);
      });
  });

  menu.addItem((item) => {
    item
      .setTitle("Transform...")
      .setIcon("code")
      .onClick(() => {
        const existingExpr =
          currentAction?.type === "transform" ? currentAction.expression : null;
        onOpenTransformModal(key, existingExpr);
      });
  });

  if (currentAction) {
    menu.addSeparator();
    menu.addItem((item) => {
      item
        .setTitle("Clear action")
        .setIcon("x")
        .onClick(() => {
          onPropertyAction(key, null);
        });
    });
  }

  menu.showAtMouseEvent(event);
}
