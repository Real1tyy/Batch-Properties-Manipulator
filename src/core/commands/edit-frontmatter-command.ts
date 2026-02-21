import type { App, TFile } from "obsidian";
import type { Frontmatter } from "@real1ty-obsidian-plugins";
import type { Command } from "@real1ty-obsidian-plugins";

export class EditFrontmatterCommand implements Command {
  private app: App;
  private file: TFile;
  private before: Frontmatter;
  private after: Frontmatter;

  constructor(app: App, file: TFile, before: Frontmatter, after: Frontmatter) {
    this.app = app;
    this.file = file;
    this.before = before;
    this.after = after;
  }

  async execute(): Promise<void> {
    await this.writeFrontmatter(this.after);
  }

  async undo(): Promise<void> {
    await this.writeFrontmatter(this.before);
  }

  getType(): string {
    return "edit-frontmatter";
  }

  canUndo(): boolean {
    return this.app.vault.getFileByPath(this.file.path) !== null;
  }

  private async writeFrontmatter(frontmatter: Frontmatter): Promise<void> {
    await this.app.fileManager.processFrontMatter(this.file, (fm) => {
      // Remove all existing keys first
      for (const key of Object.keys(fm)) {
        delete fm[key];
      }
      // Set new keys
      for (const [key, value] of Object.entries(frontmatter)) {
        fm[key] = value;
      }
    });
  }
}
