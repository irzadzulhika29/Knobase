import { LoaderCircle, type LucideIcon } from "lucide-react";
import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

const VARIANTS = {
  primary: "bg-accent text-on-accent hover:bg-accent-hover",
  secondary: "bg-surface text-ink ring-1 ring-inset ring-rule hover:bg-wash",
  danger: "bg-danger text-white hover:bg-danger/90",
  ghost: "text-accent-deep hover:bg-accent-soft",
};
const SIZES = {
  lg: "h-[47px] gap-3 px-6 text-[17px]",
  md: "h-11 gap-2 px-4.5 text-[15px]",
  sm: "h-9 gap-2 px-3 text-sm",
};
type Look = { variant?: keyof typeof VARIANTS; size?: keyof typeof SIZES; icon?: LucideIcon; children: ReactNode };

const look = ({ variant = "primary", size = "md" }: Partial<Look>, extra = "") =>
  `inline-flex shrink-0 items-center justify-center rounded-lg font-medium whitespace-nowrap transition-[background-color,scale] duration-150 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-55 ${VARIANTS[variant]} ${SIZES[size]} ${extra}`;

export function Button({
  variant,
  size,
  icon: Icon,
  pending = false,
  className,
  children,
  disabled,
  type = "button",
  ...rest
}: Look & { pending?: boolean } & ComponentProps<"button">) {
  return (
    <button {...rest} type={type} disabled={disabled || pending} aria-busy={pending || undefined} className={look({ variant, size }, className)}>
      {pending ? (
        <LoaderCircle className="size-[1.15em] animate-spin" aria-hidden="true" />
      ) : (
        Icon && <Icon className="size-[1.15em]" aria-hidden="true" />
      )}
      {children}
    </button>
  );
}

export function ButtonLink({ variant, size, icon: Icon, className, children, ...rest }: Look & ComponentProps<typeof Link>) {
  return (
    <Link {...rest} className={look({ variant, size }, className)}>
      {Icon && <Icon className="size-[1.15em]" aria-hidden="true" />}
      {children}
    </Link>
  );
}

export function IconButton({ icon: Icon, label, className = "", ...rest }: { icon: LucideIcon; label: string } & ComponentProps<"button">) {
  return (
    <button
      type="button"
      {...rest}
      aria-label={label}
      title={label}
      className={`relative grid size-10 shrink-0 place-items-center rounded-lg text-muted transition-colors hover:bg-line hover:text-ink disabled:opacity-50 ${className}`}
    >
      <Icon className="size-5" aria-hidden="true" />
    </button>
  );
}
