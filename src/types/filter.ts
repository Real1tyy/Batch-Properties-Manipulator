export interface FileFilter {
  filenameJs: string;
  frontmatterJs: string;
  contentJs: string;
}

export const EMPTY_FILTER: Readonly<FileFilter> = Object.freeze({
  filenameJs: "",
  frontmatterJs: "",
  contentJs: "",
});

export function isFilterEmpty(filter: FileFilter): boolean {
  return (
    !filter.filenameJs.trim() &&
    !filter.frontmatterJs.trim() &&
    !filter.contentJs.trim()
  );
}
