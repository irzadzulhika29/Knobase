import {
  Braces,
  Camera,
  Clock3,
  Coins,
  FileText,
  Globe,
  KeyRound,
  Layers,
  type LucideIcon,
  Menu as MenuIcon,
  MessageCircle,
  MessageSquareMore,
  MessagesSquare,
  Palette,
  ShieldCheck,
} from "lucide-react";
import type { Metadata } from "next";
import Image, { type StaticImageData } from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { ButtonLink } from "@/components/button";
import { IconTile, type Tone } from "@/components/icon-tile";
import { Logo } from "@/components/logo";
import { Menu, MenuLink } from "@/components/menu";
import { Accordion, type Item } from "./_landing/accordion";
import { Answered, ChatCard, Unanswered } from "./_landing/chat-card";
import fileShot from "./_landing/file.webp";
import folderArt from "./_landing/folder.webp";
import kedaiArt from "./_landing/kedai.webp";
import klinikArt from "./_landing/klinik.webp";
import personaShot from "./_landing/persona.webp";
import talksShot from "./_landing/percakapan.webp";
import { type ProductTab, ProductTabs } from "./_landing/product-tabs";
import overviewShot from "./_landing/ringkasan.webp";
import robotArt from "./_landing/robot.webp";
import tanyaArt from "./_landing/tanya.webp";
import tokoArt from "./_landing/toko.webp";

export const metadata: Metadata = {
  title: { absolute: "Knobase: chatbot yang menjawab dari file bisnismu" },
  description: "Unggah FAQ, katalog, atau daftar harga. Knobase menjawab pertanyaan pelanggan di websitemu, lengkap dengan sumbernya.",
};

const NAV = [
  ["#cara-kerja", "Cara kerja"],
  ["#fitur", "Fitur"],
  ["#developer", "Developer"],
  ["#pertanyaan", "Pertanyaan"],
] as const;

const TABS: ProductTab[] = [
  {
    name: "File",
    title: "Unggah file yang sudah kamu punya",
    body: "FAQ, katalog, daftar harga, atau SOP langsung jadi bahan jawaban. Tidak perlu menulis alur percakapan.",
    points: ["PDF, DOCX, TXT, dan MD sampai 20 MB", "Statusnya terlihat sampai file siap dipakai"],
    panel: "bg-lemon",
    visual: { image: fileShot, alt: "Halaman File berisi lima file milik Kopi Sinar Pagi dengan statusnya" },
  },
  {
    name: "Persona",
    title: "Atur cara bot bicara",
    body: "Beri nama, peran, gaya bahasa, dan sapaan. Hasilnya bisa dicoba di sebelahnya tanpa pindah halaman.",
    points: ["Ramah, formal, atau santai", "Kalimat sendiri untuk saat bot tidak tahu"],
    panel: "bg-mint",
    visual: { image: personaShot, alt: "Halaman Persona dengan nama bot, instruksi, dan gaya bahasa" },
  },
  {
    name: "Playground",
    title: "Coba dulu sebelum pelanggan bertanya",
    body: "Tanyakan hal yang biasa masuk ke admin, termasuk yang tidak ada di file. Ganti model AI kalau jawabannya kurang pas.",
    points: ["Sumber tiap jawaban ikut ditampilkan", "Model bisa diganti kapan saja"],
    panel: "bg-lime",
    visual: (
      <ChatCard className="w-full max-w-[440px]">
        <Answered />
      </ChatCard>
    ),
  },
  {
    name: "Percakapan",
    title: "Baca apa saja yang pelanggan tanyakan",
    body: "Semua percakapan terkumpul di satu daftar. Yang tidak terjawab bisa disaring, supaya kamu tahu apa yang perlu ditambah.",
    points: ["Saringan khusus yang tidak terjawab", "Semua channel di satu tempat"],
    panel: "bg-sky-soft",
    visual: { image: talksShot, alt: "Halaman Percakapan berisi pertanyaan pelanggan, dua di antaranya bertanda tidak terjawab" },
  },
];

const HONEST: Item[] = [
  { title: "Sumbernya ikut disebut", body: "Di bawah jawaban ada nama file dan bagiannya, jadi kamu dan pelanggan bisa memeriksa asalnya." },
  { title: "Tidak ada di file, tidak dijawab", body: "Bot mengirim kalimat yang kamu tulis sendiri, lalu memberi kontak yang bisa dihubungi." },
  { title: "File diganti, jawaban ikut berganti", body: "Hapus daftar harga lama dan unggah yang baru. Bot berhenti memakai isi yang lama." },
];
const CHANNEL: Item[] = [
  { title: "Diatur satu kali", body: "File, persona, dan model melekat ke project. Semua channel memakai pengaturan yang sama." },
  { title: "Dipasang dengan satu baris kode", body: "Tempel di website mana pun, termasuk WordPress atau lewat Google Tag Manager." },
  { title: "Satu project untuk satu bot", body: "Punya beberapa bisnis? Buat project terpisah. File dan percakapannya tidak tercampur." },
];

const CHANNELS: [LucideIcon, string, string, Tone][] = [
  [Globe, "Website", "Sudah bisa", "green"],
  [Braces, "REST API", "Sudah bisa", "sky"],
  [MessageCircle, "WhatsApp", "Segera hadir", "plain"],
  [Camera, "Instagram", "Segera hadir", "plain"],
];

const REASONS: [LucideIcon, Tone, string, string][] = [
  [Layers, "green", "Model AI bisa dipilih", "Pakai model hemat untuk pertanyaan ringan, atau yang lebih teliti untuk dokumen rumit."],
  [MessagesSquare, "sky", "Ingat isi obrolan", "Pelanggan bisa bertanya lanjutan seperti “kalau hari Senin?” tanpa mengulang dari awal."],
  [ShieldCheck, "mint", "Terkunci ke domainmu", "Key di website hanya berlaku di domain yang kamu daftarkan, jadi tidak bisa dipasang di website orang lain."],
  [Coins, "amber", "Pemakaian mudah dibaca", "Kredit terpakai dihitung per project, dan sisanya selalu terlihat di menu samping."],
  [Palette, "mint", "Ikut warna merekmu", "Ganti nama bot, sapaan, dan warna widget supaya menyatu dengan websitemu."],
  [Clock3, "green", "Menjawab di luar jam kerja", "Pertanyaan tengah malam tetap dibalas, dan tersimpan untuk kamu baca paginya."],
];

const EXAMPLES: [string, string, string, string[], string, StaticImageData][] = [
  ["Toko online", "Berapa lama kirim ke Makassar?", "pengiriman-dan-retur.txt", ["Ongkir", "Retur", "Stok"], "from-mint to-[#f2fffc]", tokoArt],
  ["Klinik", "Scaling gigi berapa biayanya?", "layanan-dan-biaya.docx", ["Tarif", "Jadwal", "Persiapan"], "from-[#ffdbe8] to-[#fff6f9]", klinikArt],
  ["Kedai dan kafe", "Boleh bawa kucing ke kedai?", "faq.md", ["Jam buka", "Menu", "Aturan"], "from-lemon to-[#fdffef]", kedaiArt],
];

const FAQ: Item[] = [
  {
    title: "Apakah bot bisa mengarang jawaban?",
    body: "Bot diarahkan menjawab hanya dari file di project itu dan menyebut sumbernya. Kalau informasinya tidak ditemukan, bot mengirim kalimat tidak tahu yang kamu tulis. Tetap coba dulu pertanyaan pentingmu di Playground.",
  },
  { title: "Perlu bisa koding?", body: "Tidak. Untuk memasang di website, kamu cukup menyalin satu baris kode dari halaman Pemasangan." },
  { title: "File apa saja yang bisa diunggah?", body: "PDF, DOCX, TXT, dan MD, maksimal 20 MB per file. PDF hasil pindaian gambar belum bisa dibaca karena tidak ada teksnya." },
  {
    title: "Kapan WhatsApp dan Instagram siap?",
    body: "Keduanya sedang disiapkan. Sekarang bot bisa dipakai di website dan lewat REST API. Nanti file dan persona yang sama dipakai di sana, jadi tidak perlu diatur ulang.",
  },
  {
    title: "Fileku disimpan di mana?",
    body: "Di penyimpanan privat. Untuk mencari dan menyusun jawaban, isinya diproses oleh penyedia layanan AI. Kalau file dihapus, isinya ikut dihapus dari pencarian.",
  },
  { title: "Bisa menjawab dalam bahasa lain?", body: "Bisa. Pilih “Ikuti penanya” di Persona, dan bot membalas dengan bahasa yang dipakai pelanggan." },
];

const title = "font-display font-bold tracking-[-0.025em] text-balance";

export default function LandingPage() {
  return (
    <div className="overflow-x-clip bg-surface pb-2">
      <a href="#utama" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-xl focus:bg-surface focus:px-4 focus:py-2">
        Lewati menu
      </a>
      <header data-sticky className="sticky top-4 z-40 -mb-20 px-4 sm:top-5">
        <div className="mx-auto flex h-16 max-w-[1080px] items-center gap-2 rounded-[20px] bg-white pr-2 pl-4 shadow-card">
          <Link href="/" aria-label="Knobase, halaman depan" className="mr-auto rounded-xl">
            <Logo />
          </Link>
          <nav aria-label="Bagian halaman" className="mr-auto hidden lg:block">
            <ul className="flex gap-1">
              {NAV.map(([href, label]) => (
                <li key={href}>
                  <a href={href} className="grid h-11 place-items-center rounded-xl px-4 font-medium transition-colors hover:bg-wash">
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          <Link href="/masuk" className="hidden h-11 place-items-center rounded-xl px-4 font-semibold transition-colors hover:bg-wash sm:grid">
            Masuk
          </Link>
          <ButtonLink href="/daftar">Coba gratis</ButtonLink>
          <Menu
            label="Buka menu"
            className="grid size-11 place-items-center rounded-xl transition-colors hover:bg-wash lg:hidden"
            trigger={<MenuIcon className="size-5" aria-hidden="true" />}
          >
            {NAV.map(([href, label]) => (
              <MenuLink key={href} href={href}>
                {label}
              </MenuLink>
            ))}
            <MenuLink href="/masuk">Masuk</MenuLink>
          </Menu>
        </div>
      </header>

      <main id="utama">
        <section className="on-dark relative isolate m-2 overflow-clip rounded-[28px] bg-forest px-4 pt-32 text-center text-white sm:pt-40">
          <span aria-hidden="true" className="landing-glow absolute inset-0 -z-10" />
          <h1 className={`${title} mx-auto max-w-[14ch] text-[42px] leading-[1.04] sm:text-[64px] lg:text-[76px]`}>Chatbot yang menjawab dari file bisnismu</h1>
          <p className="mx-auto mt-6 max-w-[54ch] text-lg text-white/85">
            Unggah FAQ, katalog, atau daftar harga. Knobase menjawab pertanyaan pelanggan di websitemu, lengkap dengan sumbernya.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <ButtonLink href="/daftar" size="lg">
              Buat chatbot gratis
            </ButtonLink>
            <a href="#cara-kerja" className="inline-flex h-12 items-center rounded-xl px-5.5 font-semibold ring-1 ring-white/40 transition-colors ring-inset hover:bg-white/10">
              Lihat cara kerjanya
            </a>
          </div>
          <p className="mt-4 text-sm text-white/75">Tanpa kartu kredit</p>
          <div className="relative mx-auto mt-8 max-w-[1120px] lg:mt-20">
            <Image src={folderArt} alt="" preload sizes="200px" className="absolute bottom-full left-2 -mb-5 hidden w-[150px] -rotate-6 lg:block xl:-left-6 xl:w-[215px]" />
            <Image
              src={robotArt}
              alt=""
              preload
              sizes="250px"
              className="relative z-10 mx-auto -mb-5 w-[170px] lg:absolute lg:right-0 lg:bottom-full lg:w-[180px] xl:-right-8 xl:w-[250px]"
            />
            <div className="h-[230px] overflow-clip rounded-t-card shadow-float sm:h-[440px] lg:h-[560px]">
              <Image
                src={overviewShot}
                alt="Dashboard Knobase berisi jumlah percakapan, grafik aktivitas, dan file terbaru"
                preload
                sizes="(min-width: 1200px) 1120px, 100vw"
                className="h-auto w-full max-sm:w-[640px] max-sm:max-w-none"
              />
            </div>
            <ChatCard className="absolute -right-3 -bottom-24 hidden w-[350px] lg:block xl:-right-16">
              <Answered />
            </ChatCard>
          </div>
        </section>

        <section id="cara-kerja" className="mx-auto max-w-[1240px] px-4 py-24 sm:py-32">
          <h2 className={`${title} mx-auto mb-10 max-w-[20ch] text-center text-[36px] leading-[1.08] sm:text-[52px]`}>Dari file ke chatbot dalam empat langkah</h2>
          <ProductTabs label="Langkah membuat chatbot" tabs={TABS} />
        </section>

        <div id="fitur" className="mx-auto max-w-[1160px] space-y-24 px-4 pb-24 sm:space-y-36 sm:pb-36">
          <Feature
            heading="Kalau tidak ada di file, bot bilang tidak tahu"
            items={HONEST}
            name="jujur"
            glow="bg-[radial-gradient(closest-side,rgb(204_252_164/0.9),transparent)]"
          >
            <ChatCard className="w-full max-w-[430px]">
              <Unanswered />
            </ChatCard>
          </Feature>
          <Feature
            heading="Satu bot untuk semua tempat pelanggan bertanya"
            items={CHANNEL}
            name="channel"
            glow="bg-[radial-gradient(closest-side,rgb(170_253_232/0.9),transparent)]"
            reverse
          >
            <ul className="w-full max-w-[430px] space-y-3">
              {CHANNELS.map(([icon, name, status, tone]) => (
                <li key={name} className="flex items-center gap-3.5 rounded-card bg-surface p-4 shadow-card">
                  <IconTile icon={icon} tone={tone} />
                  <span className="grow text-[17px] font-semibold">{name}</span>
                  <span className={`text-sm font-medium ${tone === "plain" ? "text-muted" : "text-ok"}`}>{status}</span>
                </li>
              ))}
            </ul>
          </Feature>
        </div>

        <section className="mx-2 rounded-[28px] bg-wash px-4 py-24 sm:py-28">
          <div className="mx-auto max-w-[1160px]">
            <h2 className={`${title} max-w-[20ch] text-[36px] leading-[1.08] sm:text-[52px]`}>Yang membuatnya enak dipakai tiap hari</h2>
            <ul className="mt-14 grid gap-x-12 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
              {REASONS.map(([icon, tone, name, body]) => (
                <li key={name}>
                  <IconTile icon={icon} tone={tone} className="size-12!" />
                  <h3 className="mt-5 font-display text-xl font-bold">{name}</h3>
                  <p className="mt-2 text-muted">{body}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="mx-auto max-w-[1240px] px-4 py-24 sm:py-32">
          <h2 className={`${title} mx-auto max-w-[22ch] text-center text-[36px] leading-[1.08] sm:text-[52px]`}>Untuk pertanyaan yang masuk berulang kali</h2>
          <p className="mx-auto mt-4 max-w-[54ch] text-center text-[17px] text-muted">Tiga contoh pemakaian, dengan file yang biasanya sudah ada.</p>
          <ul className="mt-12 grid gap-4 lg:grid-cols-3">
            {EXAMPLES.map(([name, question, file, topics, colors, art]) => (
              <li key={name} className={`flex flex-col rounded-[28px] bg-linear-to-b p-7 sm:p-8 ${colors}`}>
                <h3 className="font-semibold text-soft">{name}</h3>
                <p className="mt-3 max-w-[14ch] font-display text-[30px] leading-[1.12] font-bold tracking-[-0.02em]">{question}</p>
                <Image src={art} alt="" sizes="260px" className="mx-auto mt-6 mb-8 h-[220px] w-auto" />
                <p className="mt-auto flex items-center gap-2.5 font-medium">
                  <FileText className="size-5 shrink-0" strokeWidth={1.9} aria-hidden="true" />
                  <span className="min-w-0 wrap-anywhere">Dijawab dari {file}</span>
                </p>
                <p className="mt-2 text-soft">Juga untuk: {topics.join(", ").toLowerCase()}</p>
              </li>
            ))}
          </ul>
        </section>

        <section id="developer" className="mx-2 rounded-[28px] bg-mint px-4 py-20 sm:py-24">
          <div className="mx-auto max-w-[1160px]">
            <h2 className={`${title} max-w-[18ch] text-[36px] leading-[1.08] sm:text-[52px]`}>Satu endpoint untuk tiap project</h2>
            <p className="mt-4 max-w-[56ch] text-[17px] text-soft">Pakai widget yang sudah jadi, atau panggil API-nya dan buat tampilan sendiri.</p>
            <div className="mt-12 grid gap-4 lg:grid-cols-2">
              <Code
                title="Widget website"
                body="Tempel sebelum penutup body. Chat langsung muncul di pojok halaman."
                code={`<script\n  src="https://api.domainmu.com/widget.js"\n  data-project="ID_PROJECT"\n  data-key="pk_..."\n  async\n></script>`}
              />
              <Code
                title="REST API"
                body="Panggil dari server. Jawaban datang bersama sumber dan ID percakapan."
                code={`curl https://api.domainmu.com/v1/projects/ID_PROJECT/chat \\\n  -H "Authorization: Bearer $KNOBASE_SECRET_KEY" \\\n  -H "Content-Type: application/json" \\\n  -d '{"message": "Jam buka toko?"}'`}
              />
              <Note icon={KeyRound} title="Dua jenis key">
                Key publik untuk browser dan terkunci ke domainmu. Key rahasia untuk server, dan hanya ditampilkan sekali saat dibuat.
              </Note>
              <Note icon={MessageSquareMore} title="Jawaban mengalir">
                Teks dikirim sedikit demi sedikit lewat server-sent events, jadi pelanggan tidak menatap layar kosong.
              </Note>
            </div>
          </div>
        </section>

        <section className="on-dark relative isolate mx-2 mt-2 overflow-clip rounded-[28px] bg-forest px-4 pt-24 pb-40 text-white sm:rounded-[64px] sm:pt-32">
          <span aria-hidden="true" className="landing-aurora absolute inset-x-0 bottom-0 -z-10 h-[420px]" />
          <div className="mx-auto max-w-[1160px]">
            <div className="text-center">
              <h2 className={`${title} mx-auto max-w-[16ch] text-[38px] leading-[1.06] sm:text-[60px]`}>Mulai dari satu file FAQ</h2>
              <p className="mx-auto mt-4 max-w-[50ch] text-lg text-white/85">Buat project, unggah filenya, lalu coba tanya. Pasang di website kalau jawabannya sudah pas.</p>
              <div className="mt-8">
                <ButtonLink href="/daftar" size="lg">
                  Buat chatbot gratis
                </ButtonLink>
              </div>
            </div>
            <div id="pertanyaan" className="mt-24 grid gap-8 lg:mt-32 lg:grid-cols-[0.7fr_1fr] lg:gap-16">
              <div>
                <h2 className={`${title} text-[32px] leading-[1.1] sm:text-[44px]`}>Yang sering ditanyakan</h2>
                <Image src={tanyaArt} alt="" sizes="300px" className="mt-10 hidden w-[300px] lg:block" />
              </div>
              <Accordion name="pertanyaan" items={FAQ} dark />
            </div>
          </div>
        </section>
      </main>

      <footer className="mx-2 mt-2 rounded-[28px] bg-lime px-6 py-12 sm:px-12 sm:py-16">
        <div className="mx-auto flex max-w-[1160px] flex-wrap items-start justify-between gap-x-16 gap-y-10">
          <div>
            <Logo />
            <p className="mt-4 max-w-[34ch] text-soft">Chatbot layanan pelanggan yang menjawab dari file bisnismu.</p>
          </div>
          <nav aria-label="Tautan bawah">
            <ul className="grid grid-cols-2 gap-x-12 gap-y-1 font-medium sm:grid-cols-3">
              {[...NAV, ["/masuk", "Masuk"] as const, ["/daftar", "Daftar"] as const].map(([href, label]) => (
                <li key={href}>
                  <Link href={href} className="inline-flex h-10 items-center rounded-lg underline-offset-4 hover:underline">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </footer>
    </div>
  );
}

type FeatureProps = { heading: string; items: Item[]; name: string; glow: string; reverse?: boolean; children: ReactNode };

const Feature = ({ heading, items, name, glow, reverse, children }: FeatureProps) => (
  <section className="grid items-center gap-12 lg:grid-cols-2 lg:gap-20">
    <div className={reverse ? "lg:order-2" : ""}>
      <h2 className={`${title} mb-8 text-[32px] leading-[1.1] sm:text-[44px]`}>{heading}</h2>
      <Accordion name={name} items={items} />
    </div>
    <div className="relative isolate flex min-h-[420px] items-center justify-center">
      <span aria-hidden="true" className={`absolute inset-0 -z-10 lg:-inset-10 ${glow}`} />
      {children}
    </div>
  </section>
);

const Code = ({ title: name, body, code }: { title: string; body: string; code: string }) => (
  <div className="flex min-w-0 flex-col rounded-card bg-surface p-6 sm:p-7">
    <h3 className="font-display text-xl font-bold">{name}</h3>
    <p className="mt-1.5 text-muted">{body}</p>
    <pre tabIndex={0} aria-label={`Contoh kode ${name}`} className="on-dark mt-5 grow overflow-x-auto rounded-2xl bg-forest p-5 text-[13.5px] leading-relaxed text-white">
      <code>{code}</code>
    </pre>
  </div>
);

const Note = ({ icon, title: name, children }: { icon: LucideIcon; title: string; children: ReactNode }) => (
  <div className="flex gap-4 rounded-card bg-surface p-6 sm:p-7">
    <IconTile icon={icon} tone="mint" />
    <div>
      <h3 className="font-display text-xl font-bold">{name}</h3>
      <p className="mt-1.5 text-muted">{children}</p>
    </div>
  </div>
);
