export const MAX_FILE_BYTES = 20 * 1024 * 1024;

/** Batas API publik. Dokumentasi di dashboard membaca angka yang sama. */
export const MAX_MESSAGE_CHARS = 2000;
/** Per menit. pk dihitung per pengunjung, sk dihitung per key. */
export const CHAT_PER_MINUTE = { pk: 20, sk: 120 };
/** Rem darurat bila pk_ disalahgunakan dari luar browser, tempat header Origin bisa dipalsukan. */
export const PUBLIC_CHAT_PER_DAY = 1000;
