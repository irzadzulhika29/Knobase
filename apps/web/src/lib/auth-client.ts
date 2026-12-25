"use client";
import { organizationClient } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";
import { useRouter } from "next/navigation";

export const authClient = createAuthClient({ plugins: [organizationClient()] });

export function useSignOut() {
  const router = useRouter();
  return async () => {
    await authClient.signOut();
    router.replace("/masuk");
    router.refresh();
  };
}

const MESSAGES: Record<string, string> = {
  INVALID_EMAIL_OR_PASSWORD: "Email atau kata sandi salah.",
  INVALID_PASSWORD: "Kata sandi saat ini salah.",
  INVALID_EMAIL: "Format email belum benar.",
  USER_ALREADY_EXISTS: "Email ini sudah terdaftar. Silakan masuk.",
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: "Email ini sudah terdaftar. Silakan masuk.",
  PASSWORD_TOO_SHORT: "Kata sandi minimal 10 karakter.",
  PASSWORD_TOO_LONG: "Kata sandi terlalu panjang.",
};

export function authMessage(error: { code?: string; status?: number }): string {
  if (error.status === 429) return "Terlalu banyak percobaan. Tunggu sebentar, lalu coba lagi.";
  return MESSAGES[error.code ?? ""] ?? "Permintaan gagal. Periksa koneksimu, lalu coba lagi.";
}
