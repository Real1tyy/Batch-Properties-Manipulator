import {
  SettingsNavigation,
  type SettingsSection,
  SettingsUIBuilder,
} from "@real1ty-obsidian-plugins";
import { type App, PluginSettingTab } from "obsidian";
import type { SettingsStore } from "../core/settings-store";
import type { NotesManipulatorSettingsSchema } from "../types/settings";
import type NotesManipulatorPlugin from "../main";
import { AISettingsPage } from "./pages/ai-page";
import { GeneralSettingsPage } from "./pages/general-page";
import { StatisticsPage } from "./pages/statistics-page";

export class NotesManipulatorSettingsTab extends PluginSettingTab {
  private navigation: SettingsNavigation;

  constructor(
    app: App,
    plugin: NotesManipulatorPlugin,
    settingsStore: SettingsStore,
  ) {
    super(app, plugin);

    const ui = new SettingsUIBuilder<typeof NotesManipulatorSettingsSchema>(
      settingsStore,
    );
    const sections: SettingsSection[] = [
      new GeneralSettingsPage(plugin, ui),
      new AISettingsPage(plugin, ui),
      new StatisticsPage(app, settingsStore),
    ];

    this.navigation = new SettingsNavigation({
      cssPrefix: "bpm-",
      sections,
      footerLinks: [
        {
          text: "Documentation",
          href: "https://real1tyy.github.io/Notes-Manipulator/",
        },
        {
          text: "Changelog",
          href: "https://real1tyy.github.io/Notes-Manipulator/changelog",
        },
        {
          text: "Support",
          href: "https://matejvavroproductivity.com/support/",
        },
        {
          text: "Playlist",
          href: "https://www.youtube.com/playlist?list=PLMVJknbUasLCULubO4MdCDvg9MyXu3kG4",
        },
      ],
    });
  }

  display(): void {
    this.containerEl.empty();
    this.navigation.display(this.containerEl);
  }

  hide(): void {
    this.navigation.hide();
  }
}
