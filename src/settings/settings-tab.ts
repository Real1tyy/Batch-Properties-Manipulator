import { SettingsUIBuilder } from "@real1ty-obsidian-plugins";
import { type App, PluginSettingTab } from "obsidian";
import type { SettingsStore } from "../core/settings-store";
import type { BatchPropertiesManipulatorSettingsSchema } from "../types/settings";
import type BatchPropertiesManipulatorPlugin from "../main";
import { GeneralSettingsPage } from "./pages/general-page";
import { StatisticsPage } from "./pages/statistics-page";

export interface SettingsPage {
  id: string;
  label: string;
  display(containerEl: HTMLElement): void;
  hide?(): void;
}

export class BatchPropertiesManipulatorSettingsTab extends PluginSettingTab {
  private plugin: BatchPropertiesManipulatorPlugin;
  private pages: SettingsPage[];
  private activeSectionIndex = 0;
  private navButtons: HTMLElement[] = [];
  private contentContainer: HTMLElement | null = null;

  constructor(
    app: App,
    plugin: BatchPropertiesManipulatorPlugin,
    settingsStore: SettingsStore,
  ) {
    super(app, plugin);
    this.plugin = plugin;

    const ui = new SettingsUIBuilder<
      typeof BatchPropertiesManipulatorSettingsSchema
    >(settingsStore);
    this.pages = [new GeneralSettingsPage(plugin, ui), new StatisticsPage(app)];
  }

  display(): void {
    const { containerEl } = this;
    containerEl.empty();

    this.createNavBar(containerEl);
    this.contentContainer = containerEl.createDiv("bpm-settings-content");
    this.renderActivePage();
  }

  hide(): void {
    this.pages[this.activeSectionIndex].hide?.();
  }

  private createNavBar(containerEl: HTMLElement): void {
    const nav = containerEl.createDiv("bpm-settings-nav");
    const btnContainer = nav.createDiv("bpm-nav-buttons");

    this.navButtons = [];
    this.pages.forEach((page, index) => {
      const button = btnContainer.createEl("button", { text: page.label });

      if (this.activeSectionIndex === index) {
        button.addClass("bpm-active");
      }

      button.addEventListener("click", () => {
        if (this.activeSectionIndex === index) return;
        this.pages[this.activeSectionIndex].hide?.();
        this.activeSectionIndex = index;
        this.updateNavActiveState();
        this.renderActivePage();
      });

      this.navButtons.push(button);
    });
  }

  private updateNavActiveState(): void {
    this.navButtons.forEach((button, index) => {
      if (this.activeSectionIndex === index) {
        button.addClass("bpm-active");
      } else {
        button.removeClass("bpm-active");
      }
    });
  }

  private renderActivePage(): void {
    if (!this.contentContainer) return;
    this.contentContainer.empty();
    this.pages[this.activeSectionIndex].display(this.contentContainer);
  }
}
