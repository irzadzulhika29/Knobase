"use client";
import { Check, Copy } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "./button";

export function CopyButton({ text, label = "Salin", className }: { text: string; label?: string; className?: string }) {
  const [state, setState] = useState<"idle" | "done" | "failed">("idle");

  useEffect(() => {
    if (state === "idle") return;
    const timer = setTimeout(() => setState("idle"), 2500);
    return () => clearTimeout(timer);
  }, [state]);

  return (
    <Button
      variant="secondary"
      size="sm"
      icon={state === "done" ? Check : Copy}
      className={className}
      onClick={() => navigator.clipboard.writeText(text).then(() => setState("done"), () => setState("failed"))}
    >
      <span aria-live="polite">{state === "done" ? "Tersalin" : state === "failed" ? "Gagal, salin manual" : label}</span>
    </Button>
  );
}

export function CodeBlock({ code, label }: { code: string; label: string }) {
  return (
    <div className="rounded-xl bg-wash ring-1 ring-line ring-inset">
      <div className="flex items-center justify-between gap-3 border-b border-line py-2 pr-2 pl-4">
        <span className="text-[13px] text-muted">{label}</span>
        <CopyButton text={code} label="Salin kode" />
      </div>
      <pre tabIndex={0} aria-label={label} className="overflow-x-auto px-4 py-3.5 font-mono text-[13px] leading-relaxed">
        {code}
      </pre>
    </div>
  );
}
