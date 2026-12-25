/** Kata umum yang tidak membantu pencarian kata kunci. */
const STOPWORDS = new Set(
  `ada adalah agar akan aku anda apa apakah atau bagaimana bagi bahwa berapa bisa boleh buat bukan dalam dan dapat dari
  dengan di dia gimana harus hari ini itu jadi jika juga kalau kami kamu kan kapan ke kenapa kita lagi lebih mana masih mau
  mengapa mereka nya oleh pada para saat saja sama sampai saya secara sebagai sebuah sedang semua seperti siapa sudah suatu
  tapi telah tentang tersebut tetapi tidak tolong untuk yaitu yang kah dong nih sih ya
  a an and are as at be by can do does for from how i in is it my of on or that the this to was what when where which who will
  with you your`.split(/\s+/),
);

export function keywords(text: string): string[] {
  const words = text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
  return words.filter((w) => w.length > 1 && !STOPWORDS.has(w));
}
