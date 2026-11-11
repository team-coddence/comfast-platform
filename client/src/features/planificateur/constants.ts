import type { CalendarDay } from "@/features/planificateur/types";

// Grille horaire complète (1h à minuit), au format affiché dans le design ("1 am", "2 am", ...).
export const CALENDAR_HOURS = Array.from({ length: 24 }, (_, index) => {
  const hourOfDay = (index + 1) % 24;
  const period = hourOfDay < 12 ? "am" : "pm";
  const hour12 = hourOfDay % 12 === 0 ? 12 : hourOfDay % 12;
  return `${hour12} ${period}`;
});

const DAY_LABEL_FORMATTER = new Intl.DateTimeFormat("en-US", { weekday: "short" });
const MONTH_LABEL_FORMATTER = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric" });
const EVENT_DATE_FORMATTER = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" });

/** Les 7 jours de la semaine (dimanche → samedi) contenant "aujourd'hui + weekOffset semaines". */
export function getWeekDays(weekOffset: number): CalendarDay[] {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const weekStart = new Date(today);
  weekStart.setDate(today.getDate() - today.getDay() + weekOffset * 7);

  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(weekStart);
    date.setDate(weekStart.getDate() + index);
    return { date, isToday: date.getTime() === today.getTime() };
  });
}

export function formatDayLabel(date: Date): string {
  return DAY_LABEL_FORMATTER.format(date);
}

/** Utilise le jeudi de la semaine (comme la norme ISO) pour décider du mois/année à afficher. */
export function formatMonthLabel(days: CalendarDay[]): string {
  return MONTH_LABEL_FORMATTER.format(days[4].date);
}

/** Ex: "Aug 19, 2026" — utilisé dans la popup de création d'événement. */
export function formatEventDateLabel(date: Date): string {
  return EVENT_DATE_FORMATTER.format(date);
}

/** Ex: "2:00 AM" — dérivé du même index que CALENDAR_HOURS. */
export function formatEventTimeLabel(hourIndex: number): string {
  const hourOfDay = (hourIndex + 1) % 24;
  const period = hourOfDay < 12 ? "AM" : "PM";
  const hour12 = hourOfDay % 12 === 0 ? 12 : hourOfDay % 12;
  return `${hour12}:00 ${period}`;
}

/** Index dans CALENDAR_HOURS correspondant à l'heure actuelle. */
export function getCurrentHourIndex(): number {
  const hourOfDay = new Date().getHours();
  return (hourOfDay - 1 + 24) % 24;
}

/** Valeur locale "YYYY-MM-DD" pour un <input type="date">. */
export function dateToInputValue(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/** Valeur "HH:00" (24h) pour un <input type="time">, dérivée du même index que CALENDAR_HOURS. */
export function hourIndexToTimeInputValue(hourIndex: number): string {
  const hourOfDay = (hourIndex + 1) % 24;
  return `${String(hourOfDay).padStart(2, "0")}:00`;
}

/** Inverse de hourIndexToTimeInputValue — accepte n'importe quelle "HH:MM", arrondit à l'heure. */
export function timeInputValueToHourIndex(value: string): number {
  const hourOfDay = Number(value.split(":")[0] ?? 0);
  return (hourOfDay - 1 + 24) % 24;
}

/** Nombre de semaines (dimanche → samedi) entre la semaine courante et celle contenant `value` ("YYYY-MM-DD"). */
export function getWeekOffsetForDate(value: string): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const currentWeekStart = new Date(today);
  currentWeekStart.setDate(today.getDate() - today.getDay());

  const target = new Date(`${value}T00:00:00`);
  const targetWeekStart = new Date(target);
  targetWeekStart.setDate(target.getDate() - target.getDay());

  return Math.round((targetWeekStart.getTime() - currentWeekStart.getTime()) / (7 * 24 * 60 * 60 * 1000));
}
