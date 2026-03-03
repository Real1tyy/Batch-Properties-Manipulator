import type { App, TFile } from "obsidian";
import type { Command } from "@real1ty-obsidian-plugins";

export class EditContentCommand implements Command {
  private app: App;
  private file: TFile;
  private before: string;
  private after: string;

  constructor(app: App, file: TFile, before: string, after: string) {
    this.app = app;
    this.file = file;
    this.before = before;
    this.after = after;
  }

  async execute(): Promise<void> {
    await this.app.vault.modify(this.file, this.after);
  }

  async undo(): Promise<void> {
    await this.app.vault.modify(this.file, this.before);
  }

  getType(): string {
    return "edit-content";
  }

  canUndo(): boolean {
    return this.app.vault.getFileByPath(this.file.path) !== null;
  }
}
