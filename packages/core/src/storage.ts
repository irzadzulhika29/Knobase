import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, resolve, sep } from "node:path";
import { StorageClient } from "@supabase/storage-js";
import { ASSETS_BUCKET, type AvatarId } from "./avatars.ts";
import type { Env } from "./env.ts";
import { MAX_FILE_BYTES } from "./limits.ts";

export interface FileStore {
  put(key: string, bytes: Uint8Array): Promise<void>;
  get(key: string): Promise<Uint8Array>;
  /** Menghapus satu file, atau semua file di bawah awalan itu. */
  delete(key: string): Promise<void>;
  /** Alamat sementara supaya browser mengunggah satu file ke `key`. Tidak ada di penyimpanan lokal. */
  uploadUrl?(key: string): Promise<string>;
}

export function createDiskStore(root: string): FileStore {
  const base = resolve(root);
  const pathOf = (key: string) => {
    const path = resolve(base, key);
    if (!path.startsWith(base + sep)) throw new Error("Key penyimpanan di luar folder yang diizinkan.");
    return path;
  };
  return {
    async put(key, bytes) {
      const path = pathOf(key);
      await mkdir(dirname(path), { recursive: true });
      await writeFile(path, bytes);
    },
    async get(key) {
      return new Uint8Array(await readFile(pathOf(key)));
    },
    async delete(key) {
      await rm(pathOf(key), { recursive: true, force: true });
    },
  };
}

export const STORAGE_BUCKET = "knobase-files";
const LIST_PAGE = 1000;

export type SupabaseStorageOptions = { url: string; secretKey: string };

/** Key rahasia melewati semua kebijakan akses, jadi client ini hanya boleh dibuat di server. */
const storageClient = ({ url, secretKey }: SupabaseStorageOptions) =>
  new StorageClient(`${url.replace(/\/+$/, "")}/storage/v1`, { apikey: secretKey, authorization: `Bearer ${secretKey}` });

const check = (step: string, error: { message: string } | null) => {
  if (error) throw new Error(`Supabase Storage (${step}) gagal: ${error.message}`);
};

export function createSupabaseStore(options: SupabaseStorageOptions): FileStore {
  const bucket = storageClient(options).from(STORAGE_BUCKET);
  const remove = async (keys: string[]) => check("hapus", (await bucket.remove(keys)).error);
  return {
    async put(key, bytes) {
      check("simpan", (await bucket.upload(key, bytes, { contentType: "application/octet-stream", upsert: true })).error);
    },
    async get(key) {
      const { data, error } = await bucket.download(key);
      check("baca", error);
      return new Uint8Array(await data!.arrayBuffer());
    },
    async uploadUrl(key) {
      const { data, error } = await bucket.createSignedUploadUrl(key);
      check("alamat unggah", error);
      return data!.signedUrl;
    },
    async delete(key) {
      await remove([key]);
      let previous = "";
      while (true) {
        const { data, error } = await bucket.list(key, { limit: LIST_PAGE });
        check("daftar", error);
        const keys = data!.filter((file) => file.id).map((file) => `${key}/${file.name}`);
        if (keys.length === 0) return;
        if (keys[0] === previous) throw new Error("Supabase Storage (hapus) gagal: file masih ada setelah dihapus.");
        previous = keys[0]!;
        await remove(keys);
      }
    },
  };
}

/** Hanya bucket gambar avatar yang boleh publik. */
const BUCKETS = {
  [STORAGE_BUCKET]: { public: false, fileSizeLimit: MAX_FILE_BYTES },
  [ASSETS_BUCKET]: { public: true, fileSizeLimit: 1024 * 1024, allowedMimeTypes: ["image/webp"] },
};

/** Bucket yang sudah ada hanya diperiksa, tidak diubah. */
export async function ensureBucket(options: SupabaseStorageOptions, name: keyof typeof BUCKETS): Promise<"dibuat" | "sudah ada"> {
  const client = storageClient(options);
  const wanted = BUCKETS[name];
  const { data, error } = await client.getBucket(name);
  if (data) {
    if (data.public !== wanted.public) {
      const [now, target] = data.public ? ["publik", "privat"] : ["privat", "publik"];
      throw new Error(`Bucket "${name}" bersifat ${now}. Ubah menjadi ${target} di dashboard Supabase.`);
    }
    return "sudah ada";
  }
  if (!/not found/i.test(error.message)) check("cek bucket", error);
  check("buat bucket", (await client.createBucket(name, wanted)).error);
  return "dibuat";
}

export async function publishAvatar(options: SupabaseStorageOptions, id: AvatarId, image: Uint8Array): Promise<void> {
  const bucket = storageClient(options).from(ASSETS_BUCKET);
  check("avatar", (await bucket.upload(`avatar/${id}.webp`, image, { contentType: "image/webp", cacheControl: "86400", upsert: true })).error);
}

type StoreEnv = Pick<Env, "STORAGE_DIR" | "SUPABASE_URL" | "SUPABASE_SECRET_KEY">;

export const createStore = (env: StoreEnv): FileStore =>
  env.SUPABASE_URL && env.SUPABASE_SECRET_KEY
    ? createSupabaseStore({ url: env.SUPABASE_URL, secretKey: env.SUPABASE_SECRET_KEY })
    : createDiskStore(env.STORAGE_DIR);
