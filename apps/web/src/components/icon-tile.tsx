import type { IconType } from "./icons";

const TONES = {
  green: "bg-accent-soft text-accent-deep",
  amber: "bg-warn-soft text-warn",
  plain: "bg-wash text-muted",
};
type Tone = keyof typeof TONES;

export const IconTile = ({ icon: Icon, tone = "green", className = "" }: { icon: IconType; tone?: Tone; className?: string }) => (
  <span className={`grid size-10 shrink-0 place-items-center rounded-xl ${TONES[tone]} ${className}`}>
    <Icon className="size-5" aria-hidden="true" />
  </span>
);
