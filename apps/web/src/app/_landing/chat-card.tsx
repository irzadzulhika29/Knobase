import type { ReactNode } from "react";
import { BotBubble, UnansweredNote, UserBubble } from "@/components/bubble";
import { Send } from "@/components/icons";
import { Sources } from "@/components/sources";

/** Contoh percakapan yang diam. Bentuknya sama dengan panel chat di Playground. */
export const ChatCard = ({ children, className = "" }: { children: ReactNode; className?: string }) => (
  <div className={`overflow-clip rounded-card bg-surface text-left text-ink shadow-float ${className}`}>
    <p className="border-b border-line px-5 py-3.5 font-display text-lg font-bold">Sari</p>
    <div className="space-y-4 p-4 text-[15px] sm:p-5">{children}</div>
    <div aria-hidden="true" className="flex items-center gap-2 border-t border-line p-3">
      <span className="grow rounded-xl px-4 py-2.5 text-muted ring-1 ring-rule ring-inset">Tulis pertanyaan</span>
      <span className="grid size-11 place-items-center rounded-xl bg-accent">
        <Send className="size-5" />
      </span>
    </div>
  </div>
);

export const Answered = () => (
  <>
    <UserBubble>Hari Minggu buka jam berapa?</UserBubble>
    <BotBubble>
      Hari Minggu kami buka pukul 08.00 sampai 23.00, Kak. Pesanan terakhir 30 menit sebelum tutup.
      <Sources sources={[{ n: 1, documentName: "faq.md", heading: "Jam buka", page: null }]} />
    </BotBubble>
  </>
);

export const Unanswered = () => (
  <>
    <UserBubble>Bisa bayar pakai kripto?</UserBubble>
    <BotBubble>
      Maaf Kak, saya belum menemukan jawabannya. Kakak bisa tanya langsung lewat WhatsApp 0812-0000-1234.
      <UnansweredNote />
    </BotBubble>
  </>
);
