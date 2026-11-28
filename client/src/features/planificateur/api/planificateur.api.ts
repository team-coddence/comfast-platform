import { api } from "@/lib/axios";
import { createPost, listPostsInRange } from "@/features/dashboard/api/dashboard.api";
import { postLabel } from "@/features/dashboard/utils";
import { fromServerPlatforms, toServerPlatforms } from "@/lib/platforms";
import { dateToInputValue } from "@/features/planificateur/constants";
import type { CalendarEvent } from "@/features/planificateur/types";
import type { EventPopupSubmitInput } from "@/features/planificateur/components/EventPopup";
import type { Absence } from "@/types/api";

// Le calendrier affiche les publications (onglets Évènement et Média) et les
// absences de l'espace actif, à l'heure locale du navigateur.

const HOUR = 60 * 60 * 1000;

/** hourIndex 0 = 1 h … 22 = 23 h, 23 = minuit (voir CALENDAR_HOURS). */
const hourIndexOf = (date: Date) => (date.getHours() - 1 + 24) % 24;

const startOf = (date: string, hourIndex: number) => {
  const [year, month, day] = date.split("-").map(Number);
  return new Date(year, month - 1, day, (hourIndex + 1) % 24, 0, 0, 0);
};

export async function getCalendarEvents(from: Date, to: Date): Promise<CalendarEvent[]> {
  const [posts, absences] = await Promise.all([
    listPostsInRange(from.toISOString(), to.toISOString()),
    api.get<Absence[]>("/absences", { params: { from: from.toISOString(), to: to.toISOString() } }).then((r) => r.data),
  ]);

  const postEvents = posts.map<CalendarEvent>((post) => {
    const at = new Date(post.scheduledFor);
    return {
      id: post._id,
      date: dateToInputValue(at),
      hourIndex: hourIndexOf(at),
      title: postLabel(post),
      content: post.content,
      platforms: fromServerPlatforms(post.platforms),
      kind: post.mediaUrl ? "media" : "event",
    };
  });

  const absenceEvents = absences.map<CalendarEvent>((absence) => {
    const at = new Date(absence.startsAt);
    return {
      id: absence._id,
      date: dateToInputValue(at),
      hourIndex: hourIndexOf(at),
      title: absence.user ? `${absence.title} · ${absence.user.name}` : absence.title,
      content: absence.reason,
      kind: "absence",
    };
  });

  return [...postEvents, ...absenceEvents];
}

export async function createCalendarEvent(input: EventPopupSubmitInput): Promise<{ date: string }> {
  const startsAt = startOf(input.date, input.hourIndex);

  if (input.kind === "absence") {
    await api.post("/absences", {
      title: input.title,
      reason: input.content || undefined,
      startsAt: startsAt.toISOString(),
      endsAt: new Date(startsAt.getTime() + (input.allDay ? 24 : 1) * HOUR).toISOString(),
      allDay: input.allDay,
    });
    return { date: input.date };
  }

  await createPost({
    title: input.title,
    content: input.content || input.title,
    platforms: toServerPlatforms(input.platforms),
    scheduledFor: startsAt.toISOString(),
    media: input.files[0],
  });
  return { date: input.date };
}
