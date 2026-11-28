import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Banknote, CalendarCheck, CreditCard, Inbox, Users } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader";
import { DataTable, type Column } from "@/components/shared/DataTable";
import { EmptyState } from "@/components/shared/EmptyState";
import { ErrorState } from "@/components/shared/ErrorState";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { useToast } from "@/components/ui/useToast";
import { MetricCard } from "@/features/dashboard/components/MetricCard";
import { ActivateSubscriptionModal } from "@/features/admin/components/ActivateSubscriptionModal";
import { activateSubscription, getAdminStats, type AdminSubscription } from "@/features/admin/admin.api";
import { formatDate, formatFCFA, formatNumber } from "@/lib/format";
import type { User } from "@/types/api";

export function AdminOverviewPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const queryClient = useQueryClient();
  const [toActivate, setToActivate] = useState<AdminSubscription | null>(null);
  const stats = useQuery({ queryKey: ["admin", "stats"], queryFn: getAdminStats });

  const activate = useMutation({
    mutationFn: ({ id, input }: { id: string; input: { paymentReference?: string; note?: string } }) => activateSubscription(id, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin"] });
      toast.success("Abonnement activé. Le client a été prévenu.");
      setToActivate(null);
    },
  });

  if (stats.isPending) {
    return (
      <div className="flex flex-col gap-4 px-4 pb-8 pt-4 md:px-8 md:pt-6">
        <Skeleton className="h-8 w-64" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => <Skeleton key={index} className="h-[174px]" />)}
        </div>
        <Skeleton className="h-[260px]" />
      </div>
    );
  }
  if (stats.isError) return <div className="px-4 pt-6 md:px-8"><ErrorState error={stats.error} onRetry={() => stats.refetch()} /></div>;

  const data = stats.data;
  const paidPlans = data.subscriptions.byPlan.filter((plan) => plan.count > 0).map((plan) => `${plan.name} : ${plan.count}`).join(" · ");

  const requestColumns: Column<AdminSubscription>[] = [
    { key: "workspace", header: "Espace", render: (s) => <span className="font-semibold text-gray-900">{s.workspace?.name ?? "—"}</span> },
    { key: "plan", header: "Offre", width: "w-[140px]", render: (s) => s.plan.name },
    { key: "amount", header: "Montant", width: "w-[160px]", render: (s) => `${formatFCFA(s.amount)} / ${s.billingCycle === "yearly" ? "an" : "mois"}` },
    { key: "by", header: "Demandé par", width: "w-[180px]", render: (s) => s.requestedBy?.name ?? "—" },
    { key: "actions", header: "", width: "w-[110px]", align: "right", render: (s) => <Button size="sm" onClick={() => setToActivate(s)}>Activer</Button> },
  ];

  const userColumns: Column<User>[] = [
    {
      key: "user",
      header: "Utilisateur",
      render: (u) => (
        <div className="flex items-center gap-2.5">
          <Avatar name={u.name} src={u.avatarUrl ?? undefined} size="sm" />
          <div className="flex min-w-0 flex-col">
            <span className="truncate font-semibold text-gray-900">{u.name}</span>
            <span className="truncate text-[11px] text-gray-400">{u.email}</span>
          </div>
        </div>
      ),
    },
    { key: "verified", header: "E-mail", width: "w-[130px]", render: (u) => (u.emailVerified ? <Badge tone="green">Confirmé</Badge> : <Badge tone="amber">À confirmer</Badge>) },
    { key: "date", header: "Inscrit le", width: "w-[130px]", render: (u) => formatDate(u.createdAt) },
  ];

  return (
    <div className="flex flex-col gap-6 pb-8">
      <PageHeader title="Super-admin" description="Vue d'ensemble de la plateforme Comfast." />
      <div className="grid grid-cols-1 gap-4 px-4 sm:grid-cols-2 md:px-8 xl:grid-cols-4 xl:gap-5">
        <MetricCard id="mrr" icon={Banknote} title="Revenu mensuel" subtitle="Abonnements actifs" value={formatFCFA(data.revenue.mrr)} badgeLabel={`${data.subscriptions.active} payant(s)`} footerLabel="Voir les abonnements" dark onFooterClick={() => navigate("/admin/subscriptions?status=active")} />
        <MetricCard id="users" icon={Users} title="Utilisateurs" subtitle={`${data.users.suspended} suspendu(s)`} value={formatNumber(data.users.total)} badgeLabel={`+${data.users.newThisMonth} ce mois-ci`} footerLabel="Gérer les utilisateurs" onFooterClick={() => navigate("/admin/users")} />
        <MetricCard id="pending" icon={CreditCard} title="Demandes en attente" subtitle={paidPlans || "Aucun abonnement payant"} value={formatNumber(data.subscriptions.pending)} badgeLabel={`${data.workspaces.total} espaces`} footerLabel="Traiter les demandes" onFooterClick={() => navigate("/admin/subscriptions?status=pending")} />
        <MetricCard id="posts" icon={CalendarCheck} title="Publications" subtitle={`${formatNumber(data.posts.scheduled)} planifiée(s), ${formatNumber(data.posts.failed)} échec(s)`} value={formatNumber(data.posts.published)} badgeLabel={`+${data.posts.publishedThisMonth} ce mois-ci`} footerLabel="Configuration" onFooterClick={() => navigate("/admin/system")} />
      </div>

      <section className="flex flex-col gap-3 px-4 md:px-8">
        <h2 className="font-sans text-[15px] font-semibold text-gray-900">Demandes d'abonnement à traiter</h2>
        <DataTable
          columns={requestColumns}
          rows={data.pendingRequests}
          rowKey={(s) => s._id}
          empty={<EmptyState icon={Inbox} title="Aucune demande en attente" description="Les demandes d'offre payante envoyées par les clients apparaîtront ici." />}
        />
      </section>

      <section className="flex flex-col gap-3 px-4 md:px-8">
        <h2 className="font-sans text-[15px] font-semibold text-gray-900">Dernières inscriptions</h2>
        <DataTable columns={userColumns} rows={data.recentUsers} rowKey={(u) => u._id} empty={<EmptyState icon={Users} title="Aucun utilisateur" />} />
      </section>

      {toActivate && (
        <ActivateSubscriptionModal
          subscription={toActivate}
          onClose={() => setToActivate(null)}
          onActivate={(input) => activate.mutateAsync({ id: toActivate._id, input }).then(() => undefined)}
        />
      )}
    </div>
  );
}
