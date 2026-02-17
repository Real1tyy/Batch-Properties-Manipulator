export interface FileFilter {
  pathRegex: string;
  filenameJs: string;
  frontmatterJs: string;
}

export const EMPTY_FILTER: FileFilter = {
  pathRegex: "",
  filenameJs: "",
  frontmatterJs: "",
};

export function isFilterEmpty(filter: FileFilter): boolean {
  return (
    !filter.pathRegex.trim() &&
    !filter.filenameJs.trim() &&
    !filter.frontmatterJs.trim()
  );
}
