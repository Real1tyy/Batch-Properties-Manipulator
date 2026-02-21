import type { App, TFile } from "obsidian";
import type { Command } from "@real1ty-obsidian-plugins";

export class DeleteFileCommand implements Command {
  private app: App;
  private filePath: string;
  private storedContents: string | null = null;

  constructor(app: App, file: TFile) {
    this.app = app;
    this.filePath = file.path;
  }

  async execute(): Promise<void> {
    const file = this.app.vault.getAbstractFileByPath(this.filePath);
    if (!file) {
      throw new Error(`File not found: ${this.filePath}`);
    }

    this.storedContents = await this.app.vault.read(file as TFile);
    await this.app.vault.trash(file as TFile, false);
  }

  async undo(): Promise<void> {
    if (this.storedContents === null) {
      throw new Error(`No stored contents for: ${this.filePath}`);
    }

    await this.app.vault.create(this.filePath, this.storedContents);
  }

  getType(): string {
    return "delete-file";
  }

  canUndo(): boolean {
    return this.storedContents !== null;
  }

  getFilePath(): string {
    return this.filePath;
  }
}
