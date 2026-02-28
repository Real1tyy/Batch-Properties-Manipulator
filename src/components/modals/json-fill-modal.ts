import { Modal } from "obsidian";
import type { App } from "obsidian";
import type { ModalMode } from "../../types";
import type { FormFillerResult, ScopeResult } from "../../core/ai";
import { FormFillerResultSchema, ScopeResultSchema } from "../../core/ai";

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
  2,
);

const SCOPE_TEMPLATE = JSON.stringify(
  {
    filenameFilter: "",
    frontmatterFilter: "",
    contentFilter: "",
  },
  null,
  2,
);

const MODE_CONFIG: Record<
  ModalMode,
  { title: string; template: string; buttonLabel: string }
> = {
  properties: {
    title: "Fill Form with JSON",
    template: FULL_TEMPLATE,
    buttonLabel: "Fill Form",
  },
  deleteFiles: {
    title: "Fill Filters with JSON",
    template: SCOPE_TEMPLATE,
    buttonLabel: "Fill Filters",
  },
  orderProperties: {
    title: "Fill Filters with JSON",
    template: SCOPE_TEMPLATE,
    buttonLabel: "Fill Filters",
  },
};

export class JSONFillModal extends Modal {
  private mode: ModalMode;
  private folderPath: string;
  private includeSubfolders: boolean;
  private onResult: (
    result: FormFillerResult | ScopeResult,
    isScopeOnly: boolean,
  ) => void;

  constructor(
    app: App,
    mode: ModalMode,
    folderPath: string,
    includeSubfolders: boolean,
    onResult: (
      result: FormFillerResult | ScopeResult,
      isScopeOnly: boolean,
    ) => void,
  ) {
    super(app);
    this.mode = mode;
    this.folderPath = folderPath;
    this.includeSubfolders = includeSubfolders;
    this.onResult = onResult;
  }

  onOpen(): void {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.addClass("bpm-json-modal");

    const config = MODE_CONFIG[this.mode];

    contentEl.createEl("h3", { text: config.title });

    const textarea = contentEl.createEl("textarea", {
      cls: "bpm-json-textarea",
    });
    textarea.value = config.template;

    const statusEl = contentEl.createDiv({ cls: "bpm-json-status" });

    const buttonRow = contentEl.createDiv({ cls: "bpm-actions" });

    const cancelBtn = buttonRow.createEl("button", {
      text: "Cancel",
      cls: "bpm-btn",
    });
    cancelBtn.addEventListener("click", () => this.close());

    const fillBtn = buttonRow.createEl("button", {
      text: config.buttonLabel,
      cls: "bpm-btn bpm-btn-cta",
    });
    fillBtn.addEventListener("click", () =>
      this.handleFill(textarea, statusEl),
    );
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

    let json: unknown;
    try {
      json = JSON.parse(raw);
    } catch (e) {
      const message = e instanceof Error ? e.message : String(e);
      statusEl.textContent = `Invalid JSON: ${message}`;
      return;
    }

    const isScopeOnly = this.mode !== "properties";
    const schema = isScopeOnly ? ScopeResultSchema : FormFillerResultSchema;

    const result = schema.safeParse({
      ...(json as Record<string, unknown>),
      folderPath: this.folderPath,
      includeSubfolders: this.includeSubfolders,
    });

    if (!result.success) {
      const issue = result.error.issues[0];
      const path = issue?.path.length ? `${issue.path.join(".")}: ` : "";
      statusEl.textContent = `Validation error: ${path}${issue?.message ?? "unknown error"}`;
      return;
    }

    this.onResult(result.data, isScopeOnly);
    this.close();
  }

  onClose(): void {
    this.contentEl.empty();
  }
}
