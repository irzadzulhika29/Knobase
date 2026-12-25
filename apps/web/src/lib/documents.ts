import type { Document } from "@knobase/core/documents";

export type FileRow = Pick<Document, "id" | "name" | "kind" | "size" | "status" | "error"> & { createdAt: string };

export const toFileRow = ({ id, name, kind, size, status, error, createdAt }: Document): FileRow => ({
  id,
  name,
  kind,
  size,
  status,
  error,
  createdAt: createdAt.toISOString(),
});
