import { createElement, useEffect } from "react";
import type { KnobaseChatProps } from "../react.d.ts";

export function KnobaseChat({ projectId, publishableKey, apiUrl, position }: KnobaseChatProps) {
  // Dimuat di browser saja, karena HTMLElement tidak ada saat render di server.
  useEffect(() => void import("./index.ts"), []);
  return createElement("knobase-chat", {
    "project-id": projectId,
    "publishable-key": publishableKey,
    "api-url": apiUrl,
    position,
  });
}
