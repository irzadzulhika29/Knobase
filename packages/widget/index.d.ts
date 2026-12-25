export interface KnobaseChatOptions {
  /** ID project dari dashboard Knobase. */
  projectId: string;
  /** Key publik berawalan pk_. Jangan pernah memakai key sk_ di browser. */
  publishableKey: string;
  /** Alamat API Knobase, contoh "https://api.contoh.com". */
  apiUrl: string;
  /** Sisi layar tempat tombol chat muncul. Bawaannya "right". */
  position?: "right" | "left";
}

/** Elemen `<knobase-chat>`. Terdaftar otomatis saat paket ini diimpor. */
export declare class KnobaseChatElement extends HTMLElement {
  open(): void;
  close(): void;
}

declare global {
  interface HTMLElementTagNameMap {
    "knobase-chat": KnobaseChatElement;
  }
}
