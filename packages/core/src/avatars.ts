import type { Env } from "./env.ts";

/** Gambarnya ada di apps/web/public/avatar. Bentuk baru memakai id baru, karena yang lama tersimpan di browser pengunjung. */
export const AVATARS = [
  { id: "robot-1", name: "Robot antena" },
  { id: "robot-2", name: "Robot headset" },
  { id: "robot-3", name: "Robot kucing" },
] as const;
export type AvatarId = (typeof AVATARS)[number]["id"];

export const AVATAR_IDS = AVATARS.map(({ id }) => id) as [AvatarId, ...AvatarId[]];
export const DEFAULT_AVATAR: AvatarId = "robot-1";

/** Bucket publik, karena avatar tampil di website pelanggan. Isinya hanya gambar bawaan, bukan file pengguna. */
export const ASSETS_BUCKET = "knobase-assets";

type AddressEnv = Pick<Env, "SUPABASE_URL" | "BETTER_AUTH_URL">;

/** Dari Supabase Storage, atau dari server web bila Supabase tidak dipakai. */
export function avatarUrl(env: AddressEnv, id: AvatarId): string {
  const base = env.SUPABASE_URL ? `${env.SUPABASE_URL.replace(/\/+$/, "")}/storage/v1/object/public/${ASSETS_BUCKET}` : env.BETTER_AUTH_URL.replace(/\/+$/, "");
  return `${base}/avatar/${id}.webp`;
}
