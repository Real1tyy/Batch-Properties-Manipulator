import type { SetPairState, ValueType } from "../../types";
import { createDefaultSetPair } from "../../types";
import { VALUE_TYPES } from "../../constants";
import { renderCollapsibleSection } from "./collapsible-section";
import { renderValueWidget } from "./value-widget-renderer";

export interface EditPropertiesSectionOptions {
  container: HTMLElement;
  setPairs: SetPairState[];
  collapsedSections: Map<string, boolean>;
  onSetPairsChange: (setPairs: SetPairState[]) => void;
  pushSnapshot: () => void;
  debouncedSnapshot: () => void;
}

export function renderEditPropertiesSection(
  options: EditPropertiesSectionOptions,
): void {
  const {
    container,
    setPairs,
    collapsedSections,
    onSetPairsChange,
    pushSnapshot,
    debouncedSnapshot,
  } = options;

  renderCollapsibleSection(
    container,
    "Add New Properties",
    collapsedSections,
    (body) => {
      body.createEl("p", {
        cls: "bpm-hint",
        text: "Add properties that don't exist yet. To modify existing properties, right-click them in the analysis table above.",
      });
      const listEl = body.createDiv({ cls: "bpm-key-list" });

      const render = () => {
        listEl.empty();
        setPairs.forEach((pair, index) => {
          const wrapper = listEl.createDiv({ cls: "bpm-set-row" });

          const topRow = wrapper.createDiv({ cls: "bpm-row" });
          const keyInput = topRow.createEl("input", {
            type: "text",
            placeholder: "key",
          });
          keyInput.value = pair.key;
          keyInput.addEventListener("input", () => {
            setPairs[index].key = keyInput.value;
            debouncedSnapshot();
          });

          const typeSelect = topRow.createEl("select", {
            cls: "bpm-type-select",
          });
          for (const vt of VALUE_TYPES) {
            typeSelect.createEl("option", { text: vt.label, value: vt.value });
          }
          typeSelect.value = pair.valueType;

          const removeBtn = topRow.createEl("button", {
            text: "✕",
            cls: "bpm-btn-icon",
          });
          removeBtn.addEventListener("click", () => {
            pushSnapshot();
            setPairs.splice(index, 1);
            render();
          });

          const valueCell = wrapper.createDiv({ cls: "bpm-value-cell" });

          const renderValueInput = () => {
            renderValueWidget(valueCell, {
              state: pair,
              onChange: () => debouncedSnapshot(),
            });
          };

          renderValueInput();

          typeSelect.addEventListener("change", () => {
            pushSnapshot();
            setPairs[index].valueType = typeSelect.value as ValueType;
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
        pushSnapshot();
        setPairs.push(createDefaultSetPair());
        onSetPairsChange(setPairs);
        render();
      });
    },
    true,
  );
}

export interface TransformSectionOptions {
  container: HTMLElement;
  transformCode: string;
  collapsedSections: Map<string, boolean>;
  onTransformCodeChange: (code: string) => void;
  debouncedSnapshot: () => void;
}

export function renderTransformSection(options: TransformSectionOptions): void {
  const {
    container,
    transformCode,
    collapsedSections,
    onTransformCodeChange,
    debouncedSnapshot,
  } = options;

  renderCollapsibleSection(
    container,
    "Transform (JavaScript)",
    collapsedSections,
    (body) => {
      body.createEl("p", {
        cls: "bpm-hint",
        text: "Function body: receives `properties` (object), must return the modified object.",
      });

      const textarea = body.createEl("textarea", {
        cls: "bpm-transform-editor",
      });
      textarea.placeholder = "return properties;";
      textarea.value = transformCode;
      textarea.rows = 8;
      textarea.addEventListener("input", () => {
        onTransformCodeChange(textarea.value);
        debouncedSnapshot();
      });
    },
    true,
  );
}
