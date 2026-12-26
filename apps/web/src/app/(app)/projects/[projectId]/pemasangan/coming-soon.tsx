import Image, { type StaticImageData } from "next/image";
import { ButtonLink } from "@/components/button";
import { Card } from "@/components/card";
import instagram from "./instagram.webp";
import whatsapp from "./whatsapp.webp";

type Channel = { name: string; image: StaticImageData; text: string };

export const COMING_SOON: Record<string, Channel> = {
  whatsapp: { name: "WhatsApp", image: whatsapp, text: "Bot ini nanti membalas chat pelanggan di nomor WhatsApp bisnismu, dengan file dan persona yang sudah kamu atur." },
  instagram: { name: "Instagram", image: instagram, text: "Bot ini nanti membalas DM di akun Instagram bisnismu, dengan file dan persona yang sudah kamu atur." },
};

export const ComingSoon = ({ channel: { name, image, text }, widgetHref }: { channel: Channel; widgetHref: string }) => (
  <Card className="flex flex-col items-center px-5 pt-6 pb-10 text-center md:pt-8 md:pb-14">
    <Image src={image} alt="" sizes="280px" className="size-70" />
    <h2 className="mt-6 font-display text-2xl font-bold">{name} segera hadir</h2>
    <p className="mt-2 max-w-[48ch] text-muted">{text}</p>
    <ButtonLink href={widgetHref} scroll={false} variant="secondary" className="mt-6">
      Pasang di website dulu
    </ButtonLink>
  </Card>
);
