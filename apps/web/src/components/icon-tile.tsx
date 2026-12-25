import type { LucideIcon } from "lucide-react";

const TONES = {
  green: "bg-accent-soft text-accent-deep",
  mint: "bg-mint-soft text-mint-deep",
  sky: "bg-sky-soft text-sky-deep",
  amber: "bg-warn-soft text-warn",
  plain: "bg-wash text-muted",
};
export type Tone = keyof typeof TONES;

export const IconTile = ({ icon: Icon, tone = "green", className = "" }: { icon: LucideIcon; tone?: Tone; className?: string }) => (
  <span className={`grid size-10 shrink-0 place-items-center rounded-xl ${TONES[tone]} ${className}`}>
    <Icon className="size-5" strokeWidth={1.9} aria-hidden="true" />
  </span>
);
