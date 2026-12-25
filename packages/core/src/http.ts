export class HttpError extends Error {
  readonly status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

type JsonRequest = {
  /** Nama layanan dan langkahnya, untuk pesan galat. */
  label: string;
  url: string;
  method?: "GET" | "POST" | "DELETE";
  headers: Record<string, string>;
  body?: unknown;
  /** 429 karena jatah bulanan habis tidak akan pulih dengan menunggu sebentar. */
  retryRateLimit?: boolean;
  retryDelayMs?: number;
};

/** Memanggil API JSON, dan mencoba lagi sampai tiga kali bila layanannya sedang terganggu. */
export async function requestJson<T>(request: JsonRequest, attempt = 0): Promise<T> {
  const { label, url, method = "POST", headers, body, retryRateLimit = true, retryDelayMs = 500 } = request;
  const res = await fetch(url, {
    method,
    headers: { "content-type": "application/json", ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(30_000),
  });
  if (((res.status === 429 && retryRateLimit) || res.status >= 500) && attempt < 3) {
    await res.body?.cancel();
    await new Promise((resolve) => setTimeout(resolve, retryDelayMs * 2 ** attempt));
    return requestJson(request, attempt + 1);
  }
  const text = await res.text();
  if (!res.ok) throw new HttpError(res.status, `${label} gagal (${res.status}): ${text.slice(0, 300)}`);
  return (text ? JSON.parse(text) : {}) as T;
}
