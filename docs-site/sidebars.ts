import type { SidebarsConfig } from "@docusaurus/plugin-content-docs";

const sidebars: SidebarsConfig = {
  tutorialSidebar: [
    {
      type: "doc",
      id: "intro",
      label: "Notes Manipulator",
    },
    "installation",
    "quickstart",
    {
      type: "category",
      label: "Features",
      collapsible: true,
      items: [
        "features/overview",
        "features/scope-and-filters",
        "features/property-analysis",
        "features/edit-properties",
        "features/edit-content",
        "features/delete-files",
        "features/property-ordering",
        "features/preview-and-diff",
        "features/undo-redo",
        "features/history",
        "features/minimized-modal",
        "features/presets",
        "features/json-form-filler",
        "features/ai-assistant",
      ],
    },
    "commands",
    "configuration",
    "faq",
    "support",
    "changelog",
  ],
};

export default sidebars;
