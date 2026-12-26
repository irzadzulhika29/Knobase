import type { ReactNode } from "react";
import { ButtonLink } from "@/components/button";
import { SiteFrame } from "./site-frame";

const heading = "font-display font-bold tracking-[-0.025em] text-balance";

/** Kerangka halaman panduan: judul dan contoh chat di atas, isi satu kolom, lalu ajakan mencoba. */
export const Guide = ({ title, lead, visual, closing, children }: { title: string; lead: string; visual: ReactNode; closing: string; children: ReactNode }) => (
  <SiteFrame>
    <div className="mx-auto max-w-[1080px] px-4 pt-32 pb-24 sm:pt-40 sm:pb-32">
      <div className="grid items-center gap-12 lg:grid-cols-[1.1fr_1fr] lg:gap-16">
        <div>
          <h1 className={`${heading} text-[40px] leading-[1.06] sm:text-[56px]`}>{title}</h1>
          <p className="mt-6 text-lg text-soft">{lead}</p>
          <ButtonLink href="/daftar" size="lg" className="mt-8">
            Buat chatbot gratis
          </ButtonLink>
        </div>
        <div className="flex justify-center">{visual}</div>
      </div>
      <div className="mt-20 max-w-[720px] space-y-14 text-[17px] sm:mt-28">{children}</div>
      <section className="mt-20 rounded-[28px] bg-surface p-7 sm:p-10">
        <h2 className={`${heading} text-[28px] leading-[1.12] sm:text-[36px]`}>{closing}</h2>
        <p className="mt-3 max-w-[56ch] text-[17px] text-soft">Buat project, unggah filenya, lalu coba tanya. Pasang di website kalau jawabannya sudah pas.</p>
        <ButtonLink href="/daftar" size="lg" className="mt-7">
          Buat chatbot gratis
        </ButtonLink>
      </section>
    </div>
  </SiteFrame>
);

export const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="space-y-4">
    <h2 className={`${heading} text-[28px] leading-[1.12] sm:text-[34px]`}>{title}</h2>
    {children}
  </section>
);

export const List = ({ items, ordered = false }: { items: string[]; ordered?: boolean }) => {
  const Tag = ordered ? "ol" : "ul";
  return (
    <Tag className={`space-y-2.5 pl-6 ${ordered ? "list-decimal" : "list-disc"}`}>
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </Tag>
  );
};

export const textLink = "font-semibold text-accent-deep underline underline-offset-4";
