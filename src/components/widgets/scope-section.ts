import type { FileFilter } from "../../types";
import { renderCollapsibleSection } from "./collapsible-section";

export interface ScopeSectionOptions {
  container: HTMLElement;
  folderPath: string;
  includeSubfolders: boolean;
  collapsedSections: Map<string, boolean>;
  onScopeChange: (folderPath: string, includeSubfolders: boolean) => void;
}

export function renderScopeSection(options: ScopeSectionOptions): void {
  const {
    container,
    folderPath,
    includeSubfolders,
    collapsedSections,
    onScopeChange,
  } = options;
  const hasScopePath = folderPath.trim() !== "" && folderPath.trim() !== "/";

  renderCollapsibleSection(
    container,
    "Scope",
    collapsedSections,
    (body) => {
      const dirRow = body.createDiv({ cls: "bpm-filter-row" });
      dirRow.createEl("label", { text: "Directory", cls: "bpm-filter-label" });
      const dirInput = dirRow.createEl("input", {
        type: "text",
        placeholder: "Leave empty for entire vault",
        cls: "bpm-filter-input",
      });
      dirInput.value = folderPath;
      dirInput.addEventListener("input", () => {
        const isFolder =
          dirInput.value.trim() !== "" && dirInput.value.trim() !== "/";
        subfolderRow.style.display = isFolder ? "" : "none";
        onScopeChange(dirInput.value, checkbox.checked);
      });

      const subfolderRow = body.createDiv({ cls: "bpm-row" });
      subfolderRow.createEl("label", { text: "Include subfolders" });
      const checkbox = subfolderRow.createEl("input", { type: "checkbox" });
      checkbox.checked = includeSubfolders;
      const isFolder = folderPath.trim() !== "" && folderPath.trim() !== "/";
      subfolderRow.style.display = isFolder ? "" : "none";

      checkbox.addEventListener("change", () => {
        onScopeChange(dirInput.value, checkbox.checked);
      });
    },
    hasScopePath,
  );
}

export interface FilterSectionOptions {
  container: HTMLElement;
  filter: FileFilter;
  collapsedSections: Map<string, boolean>;
  onFilterChange: (filter: FileFilter) => void;
}

export function renderFilterSection(options: FilterSectionOptions): void {
  const { container, filter, collapsedSections, onFilterChange } = options;

  renderCollapsibleSection(
    container,
    "Filter",
    collapsedSections,
    (body) => {
      body.createEl("p", {
        cls: "bpm-hint",
        text: "Narrow which files are targeted. All filters are ANDed together. Leave blank to match all files in scope.",
      });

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
      filenameTextarea.value = filter.filenameJs;
      filenameTextarea.rows = 3;
      filenameTextarea.addEventListener("input", () => {
        onFilterChange({ ...filter, filenameJs: filenameTextarea.value });
      });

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
      fmTextarea.value = filter.frontmatterJs;
      fmTextarea.rows = 3;
      fmTextarea.addEventListener("input", () => {
        onFilterChange({ ...filter, frontmatterJs: fmTextarea.value });
      });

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
      contentTextarea.value = filter.contentJs;
      contentTextarea.rows = 3;
      contentTextarea.addEventListener("input", () => {
        onFilterChange({ ...filter, contentJs: contentTextarea.value });
      });
    },
    true,
  );
}
