import type * as Preset from "@docusaurus/preset-classic";
import type { Config } from "@docusaurus/types";
import { themes as prismThemes } from "prism-react-renderer";

const config: Config = {
  title: "Batch Properties Manipulator",
  tagline:
    "Bulk edit, delete, and transform frontmatter properties across your Obsidian vault.",
  favicon: "img/favicon.ico",

  url: "https://Real1tyy.github.io",
  baseUrl: "/Batch-Properties-Manipulator/",

  organizationName: "Real1tyy",
  projectName: "Batch-Properties-Manipulator",

  onBrokenLinks: "throw",
  onBrokenMarkdownLinks: "warn",
  trailingSlash: false,

  i18n: {
    defaultLocale: "en",
    locales: ["en"],
  },

  presets: [
    [
      "classic",
      {
        docs: {
          path: "docs",
          routeBasePath: "/",
          sidebarPath: "./sidebars.ts",
          editUrl:
            "https://github.com/Real1tyy/Batch-Properties-Manipulator/edit/main/docs-site/",
          showLastUpdateAuthor: true,
          showLastUpdateTime: true,
        },
        blog: false,
      } satisfies Preset.Options,
    ],
  ],

  themes: [
    [
      "@easyops-cn/docusaurus-search-local",
      {
        hashed: true,
        docsRouteBasePath: "/",
        indexDocs: true,
        indexBlog: false,
        indexPages: true,
        highlightSearchTermsOnTargetPage: true,
        searchBarShortcutHint: false,
      },
    ],
  ],

  themeConfig: {
    colorMode: {
      defaultMode: "dark",
      respectPrefersColorScheme: true,
    },
    navbar: {
      title: "Batch Properties Manipulator",
      items: [
        {
          type: "docSidebar",
          sidebarId: "tutorialSidebar",
          position: "left",
          label: "Docs",
        },
        {
          href: "https://github.com/Real1tyy/Batch-Properties-Manipulator",
          label: "GitHub",
          position: "right",
        },
      ],
    },
    footer: {
      style: "dark",
      links: [
        {
          title: "Docs",
          items: [
            { label: "Introduction", to: "/" },
            { label: "Installation", to: "/installation" },
            { label: "Quick Start", to: "/quickstart" },
            { label: "Features", to: "/features/overview" },
            { label: "Configuration", to: "/configuration" },
          ],
        },
        {
          title: "Community",
          items: [
            {
              label: "GitHub Issues",
              href: "https://github.com/Real1tyy/Batch-Properties-Manipulator/issues",
            },
            {
              label: "YouTube",
              href: "https://www.youtube.com/@real1tyy",
            },
          ],
        },
      ],
      copyright: `Copyright © ${new Date().getFullYear()} Real1tyy. Built with Docusaurus.`,
    },
    prism: {
      theme: prismThemes.github,
      darkTheme: prismThemes.dracula,
    },
  } satisfies Preset.ThemeConfig,
};

export default config;
