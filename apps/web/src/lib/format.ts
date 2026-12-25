// Zona waktu ditetapkan supaya hasil render server dan browser selalu sama.
const timeZone = "Asia/Jakarta";
const date = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", year: "numeric", timeZone });
const dateTime = new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short", timeZone });
const number = new Intl.NumberFormat("id-ID");
const decimal = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 1 });

export const formatDate = (value: Date | string) => date.format(new Date(value));
export const formatDateTime = (value: Date | string) => dateTime.format(new Date(value));
const weekday = new Intl.DateTimeFormat("id-ID", { weekday: "short", timeZone });
const relative = new Intl.RelativeTimeFormat("id-ID", { numeric: "auto" });

/** `day` berbentuk "2026-12-24". */
export const formatWeekday = (day: string) => weekday.format(new Date(`${day}T12:00:00+07:00`));

export function formatAgo(value: Date, now = new Date()): string {
  const minutes = Math.round((value.getTime() - now.getTime()) / 60_000);
  if (minutes > -1) return "baru saja";
  if (minutes > -60) return relative.format(minutes, "minute");
  if (minutes > -1440) return relative.format(Math.round(minutes / 60), "hour");
  if (minutes > -10_080) return relative.format(Math.round(minutes / 1440), "day");
  return formatDate(value);
}

export const formatNumber = (value: number) => number.format(value);

export function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${decimal.format(bytes / 1024)} KB`;
  return `${decimal.format(bytes / (1024 * 1024))} MB`;
}
