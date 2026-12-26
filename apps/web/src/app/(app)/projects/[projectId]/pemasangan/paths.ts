export const PATHS = [
  { id: "widget", name: "Widget siap pakai" },
  { id: "api", name: "Ngoding sendiri" },
  { id: "whatsapp", name: "WhatsApp" },
  { id: "instagram", name: "Instagram" },
] as const;

/** Empat jalur tidak muat sebaris di HP, jadi menjadi dua baris. Dipakai halaman dan kerangkanya. */
export const PATHS_LAYOUT = "grid w-full grid-cols-2 sm:flex sm:w-auto";
