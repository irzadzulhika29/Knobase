// Zona waktu ditetapkan supaya hasil render server dan browser selalu sama.
const timeZone = "Asia/Jakarta";
const date = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", year: "numeric", timeZone });
const dateTime = new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short", timeZone });
const number = new Intl.NumberFormat("id-ID");
const decimal = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 1 });

export const formatDate = (value: Date | string) => date.format(new Date(value));
export const formatDateTime = (value: Date | string) => dateTime.format(new Date(value));
export const formatNumber = (value: number) => number.format(value);

export function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${decimal.format(bytes / 1024)} KB`;
  return `${decimal.format(bytes / (1024 * 1024))} MB`;
}
