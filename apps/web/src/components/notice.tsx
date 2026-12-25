import { CircleAlert, CircleCheck, Info } from "lucide-react";
import type { ReactNode } from "react";

const LOOK = {
  error: { icon: CircleAlert, className: "bg-danger-soft text-danger" },
  success: { icon: CircleCheck, className: "bg-accent-soft text-accent-deep" },
  warning: { icon: Info, className: "bg-warn-soft text-warn" },
};

export function Notice({ kind, children, className = "" }: { kind: keyof typeof LOOK; children: ReactNode; className?: string }) {
  const { icon: Icon, className: tone } = LOOK[kind];
  return (
    <div role={kind === "error" ? "alert" : "status"} className={`flex gap-2.5 rounded-lg px-3.5 py-3 text-sm ${tone} ${className}`}>
      <Icon className="mt-px size-[18px] shrink-0" aria-hidden="true" />
      <div className="min-w-0 wrap-anywhere">{children}</div>
    </div>
  );
}
