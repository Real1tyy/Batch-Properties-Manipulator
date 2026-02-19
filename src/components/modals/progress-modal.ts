import { type App, Modal } from "obsidian";

export class ProgressModal extends Modal {
  private progressBar!: HTMLElement;
  private statusText!: HTMLElement;
  private detailsText!: HTMLElement;
  private totalCount: number;
  private isComplete = false;
  private operationLabel: string;

  constructor(app: App, totalCount: number, operationLabel: string) {
    super(app);
    this.totalCount = totalCount;
    this.operationLabel = operationLabel;
  }

  onOpen(): void {
    const { contentEl } = this;
    contentEl.addClass("bpm-progress-modal");

    contentEl.createEl("h2", { text: this.operationLabel });

    this.statusText = contentEl.createDiv({ cls: "bpm-progress-status" });
    this.statusText.setText(`Processing 0 of ${this.totalCount} files...`);

    const progressContainer = contentEl.createDiv({
      cls: "bpm-progress-container",
    });
    this.progressBar = progressContainer.createDiv({ cls: "bpm-progress-bar" });

    this.detailsText = contentEl.createDiv({ cls: "bpm-progress-details" });
    this.detailsText.setText("Starting...");

    this.modalEl.addEventListener("click", (e) => {
      if (!this.isComplete && e.target === this.modalEl) {
        e.stopPropagation();
      }
    });
  }

  updateProgress(current: number): void {
    const percentage = Math.round((current / this.totalCount) * 100);
    this.progressBar.style.width = `${percentage}%`;
    this.statusText.setText(
      `Processing ${current} of ${this.totalCount} files...`,
    );
    this.detailsText.setText(`${percentage}% complete`);
  }

  showComplete(successCount: number, errorCount: number): void {
    this.isComplete = true;
    this.progressBar.style.width = "100%";
    this.progressBar.addClass("bpm-progress-complete");

    this.statusText.setText("Operation complete");

    const parts: string[] = [];
    if (successCount > 0) parts.push(`${successCount} succeeded`);
    if (errorCount > 0) parts.push(`${errorCount} failed`);
    this.detailsText.setText(parts.join("  \u2022  "));

    setTimeout(() => {
      this.close();
    }, 2000);
  }

  showError(message: string): void {
    this.isComplete = true;
    this.progressBar.addClass("bpm-progress-error");

    this.statusText.setText("Operation failed");
    this.detailsText.setText(message);

    setTimeout(() => {
      this.close();
    }, 3000);
  }

  onClose(): void {
    this.contentEl.empty();
  }
}
