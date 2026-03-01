import { z } from "zod";

export const FileFilterSchema = z.object({
  filenameJs: z.string(),
  frontmatterJs: z.string(),
  contentJs: z.string(),
});

export type FileFilter = z.infer<typeof FileFilterSchema>;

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
