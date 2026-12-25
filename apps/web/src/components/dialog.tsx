"use client";
import { X } from "lucide-react";
import { type ReactNode, useEffect, useId, useRef } from "react";
import { IconButton } from "./button";

type Props = { open: boolean; onClose: () => void; title: string; children: ReactNode; className?: string };

/** `<dialog>` bawaan browser sudah mengurus fokus, Escape, dan pengembalian fokus. */
export function Dialog({ open, onClose, title, children, className = "" }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (open && !dialog?.open) dialog?.showModal();
    if (!open && dialog?.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      aria-labelledby={titleId}
      className={`m-auto w-[min(30rem,calc(100vw-2rem))] rounded-card bg-surface text-ink shadow-float ${className}`}
    >
      {open && (
        <div className="p-6">
          <div className="mb-4 flex items-start justify-between gap-4">
            <h2 id={titleId} className="font-display text-xl font-bold wrap-anywhere">
              {title}
            </h2>
            <IconButton icon={X} label="Tutup" onClick={onClose} className="-mt-1.5 -mr-2" />
          </div>
          {children}
        </div>
      )}
    </dialog>
  );
}
