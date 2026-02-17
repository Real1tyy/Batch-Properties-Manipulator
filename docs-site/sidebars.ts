import type { SidebarsConfig } from "@docusaurus/plugin-content-docs";

const sidebars: SidebarsConfig = {
  tutorialSidebar: [
    {
      type: "doc",
      id: "intro",
      label: "Batch Properties Manipulator",
    },
    "installation",
    "faq",
    "support",
    "changelog",
  ],
};

export default sidebars;
