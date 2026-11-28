// French formatting helpers: amounts in FCFA, dates like "28 nov. 2026".

const TIMEZONE = "Africa/Porto-Novo";

const amountFormatter = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 });

/** 25000 → "25 000 FCFA" */
export const formatFCFA = (amount: number) => `${amountFormatter.format(amount)} FCFA`;

export const formatNumber = (value: number) => amountFormatter.format(value);

const toDate = (value: string | number | Date) => (value instanceof Date ? value : new Date(value));

/** "28 nov. 2026" */
export const formatDate = (value: string | number | Date, timeZone = TIMEZONE) =>
  toDate(value).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric", timeZone });

/** "14:30" */
export const formatTime = (value: string | number | Date, timeZone = TIMEZONE) =>
  toDate(value).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit", timeZone });

/** "28 nov. 2026 à 14:30" */
export const formatDateTime = (value: string | number | Date, timeZone = TIMEZONE) =>
  `${formatDate(value, timeZone)} à ${formatTime(value, timeZone)}`;

const relative = new Intl.RelativeTimeFormat("fr-FR", { numeric: "auto" });

/** "il y a 5 minutes", "hier"… */
export const formatRelative = (value: string | number | Date) => {
  const seconds = Math.round((toDate(value).getTime() - Date.now()) / 1000);
  const steps: [number, Intl.RelativeTimeFormatUnit][] = [
    [60, "second"], [60, "minute"], [24, "hour"], [7, "day"], [4.35, "week"], [12, "month"], [Infinity, "year"],
  ];
  let amount = seconds;
  for (const [size, unit] of steps) {
    if (Math.abs(amount) < size) return relative.format(Math.round(amount), unit);
    amount /= size;
  }
  return formatDate(value);
};

/** First letters of the first two words: "Aïcha Houngbédji" → "AH". */
export const initials = (name: string) =>
  name.trim().split(/\s+/).map((part) => part[0]).slice(0, 2).join("").toUpperCase();
