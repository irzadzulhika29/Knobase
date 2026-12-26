import Link from "next/link";
import type { ReactNode } from "react";

export const UserBubble = ({ children }: { children: ReactNode }) => (
  <p className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-md bg-accent-soft px-4 py-2.5 wrap-anywhere whitespace-pre-wrap">{children}</p>
);

export const BotBubble = ({ children }: { children: ReactNode }) => (
  <div className="w-fit max-w-[92%] rounded-2xl rounded-bl-md bg-wash px-4 py-2.5 wrap-anywhere">{children}</div>
);

/** `projectId` menambahkan jalan ke halaman File, tempat jawabannya bisa dilengkapi. */
export const UnansweredNote = ({ projectId }: { projectId?: string }) => (
  <div className="mt-2 flex flex-wrap items-center gap-x-3 border-t border-line pt-2 text-[13px]">
    <p className="text-warn">Jawabannya tidak ada di file project ini.</p>
    {projectId && (
      <Link href={`/projects/${projectId}/file`} className="inline-flex min-h-6 items-center font-semibold text-accent-deep underline underline-offset-2">
        Buka File
      </Link>
    )}
  </div>
);
