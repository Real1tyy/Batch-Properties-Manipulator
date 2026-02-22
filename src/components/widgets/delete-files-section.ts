import type { App, TFile } from "obsidian";
import { PLUGIN_ID } from "../../constants";
import { renderCollapsibleSection } from "./collapsible-section";
import { renderPaginatedFileList } from "./paginated-file-list";

export interface DeleteFilesSectionOptions {
  app: App;
  container: HTMLElement;
  matchedFiles: TFile[];
  deleteConfirmActive: boolean;
  collapsedSections: Map<string, boolean>;
  fileListPageSize: number;
  hoverParent: HTMLElement;
  onConfirmToggle: (active: boolean) => void;
  onDelete: () => void;
}

export function renderDeleteFilesSection(
  options: DeleteFilesSectionOptions,
): void {
  const {
    app,
    container,
    matchedFiles,
    collapsedSections,
    fileListPageSize,
    hoverParent,
  } = options;
  const label =
    matchedFiles.length > 0
      ? `Files to Delete (${matchedFiles.length})`
      : "Files to Delete";

  renderCollapsibleSection(
    container,
    label,
    collapsedSections,
    (body) => {
      if (matchedFiles.length === 0) {
        body.createEl("p", {
          cls: "bpm-hint",
          text: 'No files matched. Click "Analyze" in the Filter section to find files.',
        });
        return;
      }

      body.createEl("div", {
        cls: "bpm-file-list-header",
        text: `${matchedFiles.length} file${matchedFiles.length === 1 ? "" : "s"} will be deleted`,
      });

      const paths = matchedFiles.map((f) => f.path);
      renderPaginatedFileList({
        app,
        container: body,
        paths,
        pageSize: fileListPageSize,
        copyable: false,
        hoverSourceId: PLUGIN_ID,
        hoverParent,
      });
    },
    true,
  );
}

export function renderDeleteFilesActions(
  options: DeleteFilesSectionOptions,
): void {
  const {
    container,
    matchedFiles,
    deleteConfirmActive,
    onConfirmToggle,
    onDelete,
  } = options;
  const actionsEl = container.createDiv({ cls: "bpm-actions" });

  if (matchedFiles.length === 0) return;

  if (!deleteConfirmActive) {
    const deleteBtn = actionsEl.createEl("button", {
      text: `Delete ${matchedFiles.length} file${matchedFiles.length === 1 ? "" : "s"}`,
      cls: "bpm-btn bpm-btn-warning",
    });
    deleteBtn.addEventListener("click", () => {
      onConfirmToggle(true);
    });
  } else {
    const warningEl = actionsEl.createDiv({ cls: "bpm-delete-warning" });
    warningEl.createSpan({
      text: `Are you sure? This will move ${matchedFiles.length} file${matchedFiles.length === 1 ? "" : "s"} to trash.`,
    });

    const confirmBtn = warningEl.createEl("button", {
      text: "Confirm Delete",
      cls: "bpm-btn bpm-btn-warning",
    });
    confirmBtn.addEventListener("click", () => onDelete());

    const cancelBtn = warningEl.createEl("button", {
      text: "Cancel",
      cls: "bpm-btn",
    });
    cancelBtn.addEventListener("click", () => {
      onConfirmToggle(false);
    });
  }
}
