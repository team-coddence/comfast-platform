import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, Bell, CheckCheck, CheckCircle2, CreditCard, Trash2, UserPlus } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader";
import { EmptyState } from "@/components/shared/EmptyState";
import { ErrorState } from "@/components/shared/ErrorState";
import { Pagination } from "@/components/shared/Pagination";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { useToast } from "@/components/ui/useToast";
import { deleteNotification, listNotifications, markAllNotificationsRead, markNotificationRead } from "@/features/notifications/api/notifications.api";
import { errorMessage } from "@/lib/axios";
import { formatRelative } from "@/lib/format";
import type { AppNotification } from "@/types/api";

const PAGE_SIZE = 20;

const ICONS: Record<string, { icon: LucideIcon; className: string }> = {
  post_published: { icon: CheckCircle2, className: "bg-[#e6f4ea] text-[#059669]" },
  post_failed: { icon: AlertTriangle, className: "bg-red-50 text-red-600" },
  invitation_accepted: { icon: UserPlus, className: "bg-[#e0edfa] text-[#1070ff]" },
  subscription_activated: { icon: CreditCard, className: "bg-[#e6f4ea] text-[#059669]" },
  subscription_requested: { icon: CreditCard, className: "bg-amber-50 text-amber-700" },
  subscription_canceled: { icon: CreditCard, className: "bg-gray-100 text-gray-600" },
};

export function NotificationsPage() {
  const toast = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<"all" | "unread">("all");
  const [page, setPage] = useState(1);

  const notifications = useQuery({
    queryKey: ["notifications", filter, page],
    queryFn: () => listNotifications({ unread: filter === "unread" || undefined, page, page_size: PAGE_SIZE }),
    placeholderData: keepPreviousData,
  });

  const refresh = () => queryClient.invalidateQueries({ queryKey: ["notifications"] });
  const onError = (error: unknown) => toast.error(errorMessage(error));

  const readAll = useMutation({ mutationFn: markAllNotificationsRead, onSuccess: () => { refresh(); toast.success("Toutes les notifications sont lues."); }, onError });
  const read = useMutation({ mutationFn: markNotificationRead, onSuccess: refresh, onError });
  const remove = useMutation({ mutationFn: deleteNotification, onSuccess: () => { refresh(); toast.success("Notification supprimée."); }, onError });

  const open = (notification: AppNotification) => {
    if (!notification.readAt) read.mutate(notification._id);
    if (notification.link) navigate(notification.link);
  };

  const unread = notifications.data?.unread ?? 0;

  return (
    <div className="flex flex-col gap-4 pb-8">
      <PageHeader
        title="Notifications"
        description={unread ? `${unread} notification(s) non lue(s)` : "Vous êtes à jour."}
        actions={
          <Button variant="secondary" onClick={() => readAll.mutate()} disabled={!unread} loading={readAll.isPending}>
            <CheckCheck className="size-3.5" />
            Tout marquer comme lu
          </Button>
        }
      />

      <div className="flex flex-col gap-3 px-4 md:px-8">
        <div role="tablist" aria-label="Filtrer" className="flex gap-1">
          {(["all", "unread"] as const).map((value) => (
            <button
              key={value}
              type="button"
              role="tab"
              aria-selected={filter === value}
              onClick={() => {
                setFilter(value);
                setPage(1);
              }}
              className={`rounded-md px-2.5 py-1.5 text-[13px] transition-colors ${filter === value ? "bg-gray-800 font-semibold text-white" : "font-medium text-[#6b6b6b] hover:bg-gray-100"}`}
            >
              {value === "all" ? "Toutes" : "Non lues"}
            </button>
          ))}
        </div>

        {notifications.isPending ? (
          <div className="flex flex-col overflow-hidden rounded-md border border-gray-200 bg-white">
            {Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="flex items-center gap-3 border-b border-gray-200 px-4 py-4 last:border-b-0">
                <Skeleton className="size-8 shrink-0 rounded-full" />
                <div className="flex flex-1 flex-col gap-2">
                  <Skeleton className="h-4 w-1/3" />
                  <Skeleton className="h-3 w-2/3" />
                </div>
              </div>
            ))}
          </div>
        ) : notifications.isError ? (
          <ErrorState error={notifications.error} onRetry={() => notifications.refetch()} />
        ) : notifications.data.results.length === 0 ? (
          <EmptyState
            icon={Bell}
            title={filter === "unread" ? "Aucune notification non lue" : "Aucune notification"}
            description="Vous serez prévenu ici quand une publication est mise en ligne, échoue, ou quand quelqu'un rejoint votre espace."
          />
        ) : (
          <>
            <ul className="flex flex-col overflow-hidden rounded-md border border-gray-200 bg-white">
              {notifications.data.results.map((notification) => {
                const { icon: Icon, className } = ICONS[notification.type] ?? { icon: Bell, className: "bg-gray-100 text-gray-600" };
                return (
                  <li key={notification._id} className={`flex items-start gap-3 border-b border-gray-200 px-4 py-3.5 last:border-b-0 ${notification.readAt ? "" : "bg-[#e0edfa]/30"}`}>
                    <span className={`flex size-8 shrink-0 items-center justify-center rounded-full ${className}`}>
                      <Icon className="size-4" />
                    </span>
                    <button type="button" onClick={() => open(notification)} className="flex min-w-0 flex-1 flex-col gap-0.5 text-left">
                      <span className="flex items-center gap-2">
                        <span className={`text-[13px] ${notification.readAt ? "font-medium text-gray-700" : "font-semibold text-gray-900"}`}>{notification.title}</span>
                        {!notification.readAt && <span className="size-1.5 shrink-0 rounded-full bg-[#1070ff]" aria-label="Non lue" />}
                      </span>
                      {notification.body && <span className="text-[12px] text-gray-500">{notification.body}</span>}
                      <span className="text-[11px] text-gray-400">{formatRelative(notification.createdAt)}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => remove.mutate(notification._id)}
                      aria-label="Supprimer la notification"
                      className="rounded p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-700"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </li>
                );
              })}
            </ul>
            <Pagination page={page} pageSize={PAGE_SIZE} count={notifications.data.count} onChange={setPage} />
          </>
        )}
      </div>
    </div>
  );
}
