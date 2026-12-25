/** Membuat bucket privat untuk file yang diunggah. Aman diulang. Tabel dibuat oleh `npm run db:migrate`. */
import { ensureBucket, STORAGE_BUCKET } from "../packages/core/src/storage.ts";

const { SUPABASE_URL: url, SUPABASE_SECRET_KEY: secretKey } = process.env;
try {
  if (!url || !secretKey) throw new Error("SUPABASE_URL dan SUPABASE_SECRET_KEY di .env harus diisi.");
  console.log(`Bucket "${STORAGE_BUCKET}" ${await ensureBucket({ url, secretKey })} dan siap dipakai.`);
} catch (error) {
  console.error((error as Error).message);
  process.exitCode = 1;
}
