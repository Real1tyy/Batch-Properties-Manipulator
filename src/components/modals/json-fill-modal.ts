import { Modal, Notice } from "obsidian";
import type { App } from "obsidian";
import type { ModalMode } from "../../types";
import type {
  FormFillerResult,
  ScopeResult,
  OrderResult,
  ContentReplaceResult,
} from "../../core/ai/types";
import {
  FormFillerResultSchema,
  ScopeResultSchema,
  OrderResultSchema,
  ContentReplaceResultSchema,
} from "../../core/ai/types";
import type { AIResultType } from "../widgets/ai-section";

const FULL_TEMPLATE = JSON.stringify(
  {
    filenameFilter: "",
    frontmatterFilter: "",
    contentFilter: "",
    deleteProperties: [{ key: "", deleteMode: "property", valuesToRemove: [] }],
    setProperties: [
      {
        key: "",
        valueType: "string",
        value: "",
        listMode: "replace",
        transformExpression: "",
      },
    ],
  },
  null,
  4,
);

const SCOPE_TEMPLATE = JSON.stringify(
  {
    filenameFilter: "",
    frontmatterFilter: "",
    contentFilter: "",
  },
  null,
  4,
);

const CONTENT_REPLACE_TEMPLATE = JSON.stringify(
  {
    filenameFilter: "",
    frontmatterFilter: "",
    contentFilter: "",
    contentReplacements: [{ find: "", replace: "", isRegex: false }],
  },
  null,
  4,
);

function buildOrderTemplate(propertyOrder: string[]): string {
  return JSON.stringify(
    {
      filenameFilter: "",
      frontmatterFilter: "",
      contentFilter: "",
      propertyOrder,
    },
    null,
    4,
  );
}

type JSONFillResult =
  | FormFillerResult
  | ScopeResult
  | OrderResult
  | ContentReplaceResult;

const MODE_LABELS: Record<ModalMode, { title: string; buttonLabel: string }> = {
  properties: { title: "Fill Form with JSON", buttonLabel: "Fill Form" },
  deleteFiles: { title: "Fill Filters with JSON", buttonLabel: "Fill Filters" },
  orderProperties: { title: "Fill Order with JSON", buttonLabel: "Fill Order" },
  editContent: {
    title: "Fill Replacements with JSON",
    buttonLabel: "Fill Replacements",
  },
};

export class JSONFillModal extends Modal {
  private mode: ModalMode;
  private folderPath: string;
  private includeSubfolders: boolean;
  private propertyOrder: string[];
  private onResult: (result: JSONFillResult, resultType: AIResultType) => void;

  constructor(
    app: App,
    mode: ModalMode,
    folderPath: string,
    includeSubfolders: boolean,
    propertyOrder: string[],
    onResult: (result: JSONFillResult, resultType: AIResultType) => void,
  ) {
    super(app);
    this.mode = mode;
    this.folderPath = folderPath;
    this.includeSubfolders = includeSubfolders;
    this.propertyOrder = propertyOrder;
    this.onResult = onResult;
  }

  onOpen(): void {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.addClass("bpm-json-modal");

    const labels = MODE_LABELS[this.mode];

    contentEl.createEl("h3", { text: labels.title });

    const textarea = contentEl.createEl("textarea", {
      cls: "bpm-json-textarea",
    });
    textarea.value = this.getTemplate();

    const statusEl = contentEl.createDiv({ cls: "bpm-json-status" });

    const buttonRow = contentEl.createDiv({ cls: "bpm-actions" });

    const copyBtn = buttonRow.createEl("button", {
      text: "Copy",
      cls: "bpm-btn",
    });
    copyBtn.addEventListener("click", () => {
      void navigator.clipboard.writeText(textarea.value);
      new Notice("JSON copied to clipboard");
    });

    const cancelBtn = buttonRow.createEl("button", {
      text: "Cancel",
      cls: "bpm-btn",
    });
    cancelBtn.addEventListener("click", () => this.close());

    const fillBtn = buttonRow.createEl("button", {
      text: labels.buttonLabel,
      cls: "bpm-btn bpm-btn-cta",
    });
    fillBtn.addEventListener("click", () =>
      this.handleFill(textarea, statusEl),
    );
  }

  private getTemplate(): string {
    if (this.mode === "properties") return FULL_TEMPLATE;
    if (this.mode === "orderProperties")
      return buildOrderTemplate(this.propertyOrder);
    if (this.mode === "editContent") return CONTENT_REPLACE_TEMPLATE;
    return SCOPE_TEMPLATE;
  }

  private handleFill(
    textarea: HTMLTextAreaElement,
    statusEl: HTMLElement,
  ): void {
    const raw = textarea.value.trim();
    if (!raw) {
      statusEl.textContent = "Please enter JSON.";
      return;
    }

    let json: Record<string, unknown>;
    try {
      json = JSON.parse(raw) as Record<string, unknown>;
    } catch (e) {
      const message = e instanceof Error ? e.message : String(e);
      statusEl.textContent = `Invalid JSON: ${message}`;
      return;
    }

    const payload = {
      ...json,
      folderPath: this.folderPath,
      includeSubfolders: this.includeSubfolders,
    };

    const schema =
      this.mode === "properties"
        ? FormFillerResultSchema
        : this.mode === "orderProperties"
          ? OrderResultSchema
          : this.mode === "editContent"
            ? ContentReplaceResultSchema
            : ScopeResultSchema;

    const result = schema.safeParse(payload);

    if (!result.success) {
      const issue = result.error.issues[0];
      const path = issue?.path.length ? `${issue.path.join(".")}: ` : "";
      statusEl.textContent = `Validation error: ${path}${issue?.message ?? "unknown error"}`;
      return;
    }

    const resultType: AIResultType =
      this.mode === "editContent"
        ? "contentReplace"
        : this.mode === "deleteFiles"
          ? "scope"
          : "form";
    this.onResult(result.data, resultType);
    this.close();
  }

  onClose(): void {
    this.contentEl.empty();
  }
}
