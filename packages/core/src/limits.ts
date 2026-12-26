export const MAX_FILE_BYTES = 20 * 1024 * 1024;

/** Batas API publik. Dokumentasi di dashboard membaca angka yang sama. */
export const MAX_MESSAGE_CHARS = 2000;
/** Per menit. pk dihitung per pengunjung, sk dihitung per key. */
export const CHAT_PER_MINUTE = { pk: 20, sk: 120 };
/** Rem darurat bila pk_ disalahgunakan dari luar browser, tempat header Origin bisa dipalsukan. */
export const PUBLIC_CHAT_PER_DAY = 1000;
/** Supaya satu pengunjung tidak bisa menghabiskan kuota bulanan pemilik website. */
export const PUBLIC_CHAT_PER_VISITOR_DAY = 100;
/** Playground, per workspace. */
export const PLAYGROUND_PER_MINUTE = 30;

/**
 * Bagian dari kredit sebulan yang boleh dipakai pengunjung widget dalam sehari: per pengunjung, dan semuanya bersama.
 * Tanpa ini, model 20 kredit bisa menghabiskan 500 kredit dalam 25 pesan.
 */
export const VISITOR_DAILY_SHARE = 0.1;
export const PUBLIC_DAILY_SHARE = 0.3;
/** Model mahal tetap bisa dipakai bercakap sebentar walau bagiannya kecil. */
export const MIN_DAILY_REPLIES = 5;

/** Kredit per balasan tetap, jadi biaya satu balasan harus punya batas atas. Token berpikir ikut terhitung. */
export const MAX_ANSWER_TOKENS = 2000;
export const MAX_REWRITE_TOKENS = 1000;
export const MAX_HISTORY_CHARS = 1000;

/** Batas tiap workspace, supaya satu akun tidak bisa memenuhi penyimpanan yang dipakai bersama. */
export const MAX_PROJECTS = 10;
export const MAX_WORKSPACE_BYTES = 200 * 1024 * 1024;
export const UPLOADS_PER_HOUR = 200;
