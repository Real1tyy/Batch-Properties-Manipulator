import type { App, TFile } from "obsidian";
import { MacroCommand } from "@real1ty-obsidian-plugins";
import { DeleteFileCommand } from "./commands/delete-file-command";

export function buildDeleteCommands(app: App, files: TFile[]): MacroCommand {
  const macro = new MacroCommand();

  for (const file of files) {
    macro.addCommand(new DeleteFileCommand(app, file));
  }

  return macro;
}
