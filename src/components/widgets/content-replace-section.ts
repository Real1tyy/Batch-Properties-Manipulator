import type { ContentReplacePair } from "../../types";
import { createDefaultContentReplacePair } from "../../types";
import { renderCollapsibleSection } from "./collapsible-section";

export interface ContentReplaceSectionOptions {
  container: HTMLElement;
  contentReplacePairs: ContentReplacePair[];
  collapsedSections: Map<string, boolean>;
  onContentReplacePairsChange: (pairs: ContentReplacePair[]) => void;
  pushSnapshot: () => void;
  debouncedSnapshot: () => void;
}

export function renderContentReplaceSection(
  options: ContentReplaceSectionOptions,
): void {
  const {
    container,
    contentReplacePairs,
    collapsedSections,
    onContentReplacePairsChange,
    pushSnapshot,
    debouncedSnapshot,
  } = options;

  renderCollapsibleSection(
    container,
    "Content Replacements",
    collapsedSections,
    (body) => {
      body.createEl("p", {
        cls: "bpm-hint",
        text: "Find and replace text in note bodies (frontmatter is not affected).",
      });
      const listEl = body.createDiv({ cls: "bpm-key-list" });

      const render = () => {
        listEl.empty();
        contentReplacePairs.forEach((pair, index) => {
          const wrapper = listEl.createDiv({ cls: "bpm-content-replace-row" });

          const topRow = wrapper.createDiv({ cls: "bpm-row" });

          const findInput = topRow.createEl("input", {
            type: "text",
            placeholder: "Find...",
            cls: "bpm-content-find-input",
          });
          findInput.value = pair.find;
          findInput.addEventListener("input", () => {
            contentReplacePairs[index].find = findInput.value;
            debouncedSnapshot();
          });

          const replaceInput = topRow.createEl("input", {
            type: "text",
            placeholder: "Replace with...",
            cls: "bpm-content-replace-input",
          });
          replaceInput.value = pair.replace;
          replaceInput.addEventListener("input", () => {
            contentReplacePairs[index].replace = replaceInput.value;
            debouncedSnapshot();
          });

          const regexLabel = topRow.createEl("label", {
            cls: "bpm-regex-toggle",
          });
          const regexCheckbox = regexLabel.createEl("input", {
            type: "checkbox",
          });
          regexCheckbox.checked = pair.isRegex;
          regexLabel.createSpan({ text: "Regex" });
          regexCheckbox.addEventListener("change", () => {
            pushSnapshot();
            contentReplacePairs[index].isRegex = regexCheckbox.checked;
          });

          const removeBtn = topRow.createEl("button", {
            text: "✕",
            cls: "bpm-btn-icon",
          });
          removeBtn.addEventListener("click", () => {
            pushSnapshot();
            contentReplacePairs.splice(index, 1);
            render();
          });
        });
      };

      render();

      const addBtn = body.createEl("button", {
        text: "+ Add replacement",
        cls: "bpm-btn bpm-btn-add",
      });
      addBtn.addEventListener("click", () => {
        pushSnapshot();
        contentReplacePairs.push(createDefaultContentReplacePair());
        onContentReplacePairsChange(contentReplacePairs);
        render();
      });
    },
    true,
  );
}
