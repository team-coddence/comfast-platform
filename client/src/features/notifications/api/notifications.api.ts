import { api } from "@/lib/axios";
import type { AppNotification, Paginated } from "@/types/api";

export const listNotifications = (params: { unread?: boolean; page?: number; page_size?: number }) =>
  api.get<Paginated<AppNotification> & { unread: number }>("/notifications", { params }).then((r) => r.data);

export const getUnreadCount = () => api.get<{ unread: number }>("/notifications/unread-count").then((r) => r.data.unread);

export const markNotificationRead = (id: string) => api.post(`/notifications/${id}/read`);

export const markAllNotificationsRead = () => api.post("/notifications/read-all");

export const deleteNotification = (id: string) => api.delete(`/notifications/${id}`);
