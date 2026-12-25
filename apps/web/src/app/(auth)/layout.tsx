import { Zap } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { Logo } from "@/components/logo";
import { getWorkspace } from "@/lib/session";
import owner from "./pemilik-toko.webp";

export default async function AuthLayout({ children }: { children: ReactNode }) {
  if (await getWorkspace()) redirect("/ringkasan");
  return (
    <main className="grid min-h-dvh place-items-center overflow-x-clip bg-[#d9f3de] p-5 sm:p-10">
      <div className="relative isolate w-full max-w-[480px] lg:max-w-[1180px]">
        <span aria-hidden="true" className="absolute -top-6 -left-6 -z-10 size-20 rounded-full bg-linear-to-br from-accent to-accent-deep max-sm:-left-3" />
        <span aria-hidden="true" className="absolute -right-10 -bottom-7 -z-10 size-24 rounded-full bg-white max-sm:-right-3" />
        <div className="grid overflow-clip rounded-[28px] bg-surface shadow-[0_40px_90px_-30px_rgb(0_38_29/0.45)] lg:min-h-[660px] lg:grid-cols-2">
          <div className="relative flex flex-col items-center justify-center px-6 pt-8 pb-12 sm:px-12 lg:py-24">
            <Link href="/" aria-label="Knobase, halaman depan" className="mb-10 rounded-xl lg:absolute lg:top-8 lg:left-8 lg:mb-0">
              <Logo />
            </Link>
            <div className="w-full max-w-[340px]">{children}</div>
          </div>
          <div aria-hidden="true" className="relative isolate hidden items-center justify-center overflow-clip bg-linear-to-tr from-[#2dc552] to-[#8ff09c] lg:flex">
            <svg viewBox="0 0 600 680" preserveAspectRatio="xMidYMid slice" fill="none" strokeWidth="14" className="absolute inset-0 -z-10 size-full stroke-white/15">
              <path d="M-20 20C160 40 230 170 420 200S600 230 640 190" />
              <path d="M-20 120C130 150 260 210 230 360S60 560 -30 720" />
              <path d="M-30 230C70 260 110 330 70 420S-10 520 -40 540" />
              <path d="M200 -30C300 40 400 110 640 70" />
              <path d="M100 720C190 560 420 540 520 640S620 700 660 720" />
              <path d="M640 360C540 390 540 500 640 560" />
            </svg>
            <div className="relative h-[460px] w-[350px] rounded-[44px] bg-white/20 ring-1 ring-white/70 ring-inset">
              <Image src={owner} alt="" preload sizes="330px" className="absolute bottom-0 left-9 w-[330px] max-w-none" />
              <span className="absolute bottom-20 -left-8 grid size-17 place-items-center rounded-full bg-white shadow-float">
                <Zap className="size-7 fill-[#ffad12] text-[#ffad12]" />
              </span>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
