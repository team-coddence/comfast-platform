/** "17 Avr. 2026" */
export function formatTaskDate(date: Date): string {
  const label = date.toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" });
  return label.replace(/^(\d+ )(\p{L})/u, (_, day: string, letter: string) => day + letter.toUpperCase());
}

/** "03:45 PM" */
export function formatTaskTime(date: Date): string {
  return date.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });
}
