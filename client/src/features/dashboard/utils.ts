import avatarPlaceholder from "@/assets/avatar-placeholder.jpg";
import { fromServerPlatforms } from "@/lib/platforms";
import { formatDate, formatTime } from "@/lib/format";
import type { Post, PostStatus } from "@/types/api";
import type { ContentStatus, PlanningItem } from "@/features/dashboard/types";

/** "17 avr. 2026" */
export function formatTaskDate(date: Date): string {
  return formatDate(date);
}

/** "15:45" */
export function formatTaskTime(date: Date): string {
  return formatTime(date);
}

const STATUS: Record<PostStatus, ContentStatus> = {
  published: "publie",
  scheduled: "planifie",
  failed: "echoue",
  draft: "brouillon",
};

/** Titre affiché : le titre saisi, sinon la première ligne du texte. */
export const postLabel = (post: Pick<Post, "title" | "content">) =>
  post.title?.trim() || post.content.split("\n")[0].slice(0, 120);

export const toPlanningItem = (post: Post): PlanningItem => {
  const at = new Date(post.scheduledFor);
  return {
    id: post._id,
    title: postLabel(post),
    handle: post.user?.name ?? "Utilisateur supprimé",
    avatar: post.user?.avatarUrl || avatarPlaceholder,
    at: at.getTime(),
    date: formatTaskDate(at),
    time: formatTaskTime(at),
    platforms: post.platforms.length ? fromServerPlatforms(post.platforms) : undefined,
    status: STATUS[post.status],
  };
};
