import { SettingsStore as GenericSettingsStore } from "@real1ty-obsidian-plugins";
import type { Plugin } from "obsidian";
import { BatchPropertiesManipulatorSettingsSchema } from "../types/settings";

export class SettingsStore extends GenericSettingsStore<
  typeof BatchPropertiesManipulatorSettingsSchema
> {
  constructor(plugin: Plugin) {
    super(plugin, BatchPropertiesManipulatorSettingsSchema);
  }
}
