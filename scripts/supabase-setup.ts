/** Menyiapkan bucket privat untuk file pengguna dan bucket publik berisi gambar avatar. Aman diulang. Tabel dibuat oleh `npm run db:migrate`. */
import { readFile } from "node:fs/promises";
import { ASSETS_BUCKET, AVATARS } from "../packages/core/src/avatars.ts";
import { ensureBucket, publishAvatar, STORAGE_BUCKET } from "../packages/core/src/storage.ts";

const { SUPABASE_URL: url, SUPABASE_SECRET_KEY: secretKey } = process.env;
try {
  if (!url || !secretKey) throw new Error("SUPABASE_URL dan SUPABASE_SECRET_KEY di .env harus diisi.");
  const options = { url, secretKey };
  console.log(`Bucket "${STORAGE_BUCKET}" ${await ensureBucket(options, STORAGE_BUCKET)} dan siap dipakai.`);
  console.log(`Bucket "${ASSETS_BUCKET}" ${await ensureBucket(options, ASSETS_BUCKET)} dan siap dipakai.`);
  for (const { id } of AVATARS) await publishAvatar(options, id, await readFile(new URL(`../apps/web/public/avatar/${id}.webp`, import.meta.url)));
  console.log(`${AVATARS.length} gambar avatar terunggah.`);
} catch (error) {
  console.error((error as Error).message);
  process.exitCode = 1;
}
