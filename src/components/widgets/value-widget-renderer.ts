import type { ValueType, ValueFields } from "../../types";

export interface ValueWidgetBinding {
  state: ValueFields;
  onChange: () => void;
}

type WidgetRenderer = (
  container: HTMLElement,
  state: ValueFields,
  onChange: () => void,
) => void;

const WIDGET_RENDERERS: Record<ValueType, WidgetRenderer> = {
  string: (container, state, onChange) => {
    const input = container.createEl("input", {
      type: "text",
      placeholder: "value",
    });
    input.value = state.stringValue;
    input.addEventListener("input", () => {
      state.stringValue = input.value;
      onChange();
    });
  },
  number: (container, state, onChange) => {
    const input = container.createEl("input", {
      type: "number",
      placeholder: "0",
    });
    input.value = state.numberValue;
    input.addEventListener("input", () => {
      state.numberValue = input.value;
      onChange();
    });
  },
  boolean: (container, state, onChange) => {
    const wrapper = container.createDiv({ cls: "bpm-checkbox-wrapper" });
    const checkbox = wrapper.createEl("input", { type: "checkbox" });
    checkbox.checked = state.booleanValue;
    const label = wrapper.createEl("label", {
      text: state.booleanValue ? "true" : "false",
    });
    checkbox.addEventListener("change", () => {
      state.booleanValue = checkbox.checked;
      label.setText(checkbox.checked ? "true" : "false");
      onChange();
    });
  },
  list: (container, state, onChange) => {
    const modeRow = container.createDiv({ cls: "bpm-row bpm-list-mode" });
    modeRow.createEl("label", { text: "Mode:" });
    const modeSelect = modeRow.createEl("select", { cls: "bpm-select" });
    modeSelect.createEl("option", { text: "Replace", value: "replace" });
    modeSelect.createEl("option", { text: "Append", value: "append" });
    modeSelect.value = state.listMode;
    modeSelect.addEventListener("change", () => {
      state.listMode = modeSelect.value as ValueFields["listMode"];
      onChange();
    });

    const listEditor = container.createDiv({ cls: "bpm-list-editor" });

    const renderList = () => {
      listEditor.empty();
      state.listValues.forEach((val, vi) => {
        const itemRow = listEditor.createDiv({ cls: "bpm-list-item" });
        const itemInput = itemRow.createEl("input", {
          type: "text",
          placeholder: "list item",
        });
        itemInput.value = val;
        itemInput.addEventListener("input", () => {
          state.listValues[vi] = itemInput.value;
          onChange();
        });
        const removeItemBtn = itemRow.createEl("button", {
          text: "✕",
          cls: "bpm-btn-icon",
        });
        removeItemBtn.addEventListener("click", () => {
          state.listValues.splice(vi, 1);
          if (state.listValues.length === 0) {
            state.listValues.push("");
          }
          renderList();
          onChange();
        });
      });
      const addItemBtn = listEditor.createEl("button", {
        text: "+ Add item",
        cls: "bpm-btn bpm-btn-add",
      });
      addItemBtn.addEventListener("click", () => {
        state.listValues.push("");
        renderList();
      });
    };

    renderList();
  },
  date: (container, state, onChange) => {
    const input = container.createEl("input", { type: "date" });
    input.value = state.stringValue;
    input.addEventListener("input", () => {
      state.stringValue = input.value;
      onChange();
    });
  },
  datetime: (container, state, onChange) => {
    const input = container.createEl("input", { type: "datetime-local" });
    input.value = state.stringValue;
    input.addEventListener("input", () => {
      state.stringValue = input.value;
      onChange();
    });
  },
  object: (container, state, onChange) => {
    const textarea = container.createEl("textarea", {
      cls: "bpm-object-editor",
      placeholder: '{ "key": "value" }',
    });
    textarea.value = state.objectValue;
    textarea.rows = 4;
    textarea.addEventListener("input", () => {
      state.objectValue = textarea.value;
      onChange();
    });
  },
  transform: (container, state, onChange) => {
    const input = container.createEl("input", {
      type: "text",
      placeholder: "readCount + listenCount",
      cls: "bpm-transform-expression-input",
    });
    input.value = state.transformExpression;
    input.addEventListener("input", () => {
      state.transformExpression = input.value;
      onChange();
    });
  },
};

export function renderValueWidget(
  container: HTMLElement,
  binding: ValueWidgetBinding,
): void {
  container.empty();
  WIDGET_RENDERERS[binding.state.valueType](
    container,
    binding.state,
    binding.onChange,
  );
}
