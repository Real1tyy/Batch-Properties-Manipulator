export interface FileFilter {
  filenameJs: string;
  frontmatterJs: string;
}

export const EMPTY_FILTER: FileFilter = {
  filenameJs: "",
  frontmatterJs: "",
};

export function isFilterEmpty(filter: FileFilter): boolean {
  return !filter.filenameJs.trim() && !filter.frontmatterJs.trim();
}
