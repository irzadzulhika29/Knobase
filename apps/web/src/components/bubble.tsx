import type { ReactNode } from "react";

export const UserBubble = ({ children }: { children: ReactNode }) => (
  <p className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-md bg-accent-soft px-4 py-2.5 wrap-anywhere whitespace-pre-wrap">{children}</p>
);

export const BotBubble = ({ children }: { children: ReactNode }) => (
  <div className="w-fit max-w-[92%] rounded-2xl rounded-bl-md bg-wash px-4 py-2.5 wrap-anywhere">{children}</div>
);

export const UnansweredNote = () => (
  <p className="mt-2 border-t border-line pt-2 text-[13px] text-warn">Jawabannya tidak ada di file project ini.</p>
);
