import { SettingsStore as GenericSettingsStore } from "@real1ty-obsidian-plugins";
import type { Plugin } from "obsidian";
import { NotesManipulatorSettingsSchema } from "../types/settings";

export class SettingsStore extends GenericSettingsStore<
  typeof NotesManipulatorSettingsSchema
> {
  constructor(plugin: Plugin) {
    super(plugin, NotesManipulatorSettingsSchema);
  }
}
