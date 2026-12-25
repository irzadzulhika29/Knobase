"use client";
import { type ComponentProps, useEffect, useState } from "react";
import { Button } from "./button";
import { Check, Copy } from "./icons";

type CopyProps = { text: string; label?: string } & Pick<ComponentProps<typeof Button>, "variant" | "size" | "className">;

export function CopyButton({ text, label = "Salin", variant = "secondary", size = "sm", className }: CopyProps) {
  const [state, setState] = useState<"idle" | "done" | "failed">("idle");

  useEffect(() => {
    if (state === "idle") return;
    const timer = setTimeout(() => setState("idle"), 2500);
    return () => clearTimeout(timer);
  }, [state]);

  return (
    <Button
      variant={variant}
      size={size}
      icon={state === "done" ? Check : Copy}
      className={className}
      onClick={() => navigator.clipboard.writeText(text).then(() => setState("done"), () => setState("failed"))}
    >
      <span aria-live="polite">{state === "done" ? "Tersalin" : state === "failed" ? "Gagal, salin manual" : label}</span>
    </Button>
  );
}

export function CodeBlock({ code, label, copyLabel = "Salin kode" }: { code: string; label: string; copyLabel?: string }) {
  return (
    <div className="rounded-xl bg-wash ring-1 ring-line ring-inset">
      <div className="flex items-center justify-between gap-3 border-b border-line py-2 pr-2 pl-4">
        <span className="text-[13px] text-muted">{label}</span>
        <CopyButton text={code} label={copyLabel} />
      </div>
      <pre tabIndex={0} aria-label={label} className="overflow-x-auto px-4 py-3.5 font-mono text-[13px] leading-relaxed">
        {code}
      </pre>
    </div>
  );
}
