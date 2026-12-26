"use client";
import { useLinkStatus } from "next/link";
import type { ReactNode } from "react";

/** Tulisan tautan yang berdenyut selama halamannya dimuat. */
export function PendingLabel({ children }: { children: ReactNode }) {
  const { pending } = useLinkStatus();
  return <span className={pending ? "link-pending" : undefined}>{children}</span>;
}
