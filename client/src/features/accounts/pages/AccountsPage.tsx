import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link2, Plus, RefreshCw } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader";
import { DataTable, type Column } from "@/components/shared/DataTable";
import { EmptyState } from "@/components/shared/EmptyState";
import { ErrorState } from "@/components/shared/ErrorState";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { useToast } from "@/components/ui/useToast";
import { ChoosePlatformModal } from "@/features/dashboard/components/ChoosePlatformModal";
import { PLATFORM_ICON, PLATFORM_LABEL } from "@/features/dashboard/components/platformIconMap";
import { disconnectAccount, listAccounts, syncAccounts } from "@/features/accounts/accounts.api";
import { getSubscription } from "@/features/subscription/subscription.api";
import { hasRole, useWorkspace } from "@/features/workspaces/useWorkspace";
import { fromServerPlatform } from "@/lib/platforms";
import { errorMessage } from "@/lib/axios";
import { formatDate } from "@/lib/format";
import type { Account } from "@/types/api";

export function AccountsPage() {
  const toast = useToast();
  const queryClient = useQueryClient();
  const { current } = useWorkspace();
  const [params, setParams] = useSearchParams();
  const [connectOpen, setConnectOpen] = useState(false);
  const [toDisconnect, setToDisconnect] = useState<Account | null>(null);
  const isAdmin = hasRole(current?.role, "admin");

  const accounts = useQuery({ queryKey: ["accounts"], queryFn: listAccounts });
  const subscription = useQuery({ queryKey: ["subscription"], queryFn: getSubscription });
  const quota = subscription.data?.usage.socialAccounts;

  const refresh = () => Promise.all(["accounts", "dashboard-stats", "subscription"].map((key) => queryClient.invalidateQueries({ queryKey: [key] })));

  const sync = useMutation({
    mutationFn: syncAccounts,
    onSuccess: async (synced) => {
      await refresh();
      toast.success(synced.length ? `${synced.length} compte(s) synchronisé(s).` : "Aucun nouveau compte trouvé.");
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  // Au retour de l'autorisation OAuth, Zernio renvoie ici avec des paramètres
  // dans l'URL : on importe alors les comptes, une seule fois.
  const syncedOnReturn = useRef(false);
  useEffect(() => {
    if (syncedOnReturn.current || !isAdmin || params.size === 0) return;
    syncedOnReturn.current = true;
    sync.mutate();
    setParams({}, { replace: true });
  }, [isAdmin, params, setParams, sync]);

  const disconnect = useMutation({
    mutationFn: (id: string) => disconnectAccount(id),
    onSuccess: async () => {
      await refresh();
      toast.success("Compte déconnecté.");
      setToDisconnect(null);
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const columns: Column<Account>[] = [
    {
      key: "account",
      header: "Compte",
      render: (account) => {
        const key = fromServerPlatform(account.platform);
        return (
          <div className="flex items-center gap-2.5">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-gray-200 bg-white">{PLATFORM_ICON[key]}</span>
            <div className="flex min-w-0 flex-col">
              <span className="truncate font-semibold text-gray-900">{account.handle}</span>
              <span className="text-[11px] text-gray-400">{PLATFORM_LABEL[key]}</span>
            </div>
          </div>
        );
      },
    },
    { key: "status", header: "Statut", width: "w-[130px]", render: (a) => (a.status === "connected" ? <Badge tone="green" dot>Connecté</Badge> : <Badge tone="red" dot>Déconnecté</Badge>) },
    { key: "by", header: "Connecté par", width: "w-[180px]", render: (a) => a.user?.name ?? "—" },
    { key: "date", header: "Depuis le", width: "w-[130px]", render: (a) => formatDate(a.createdAt) },
    ...(isAdmin
      ? [{
          key: "actions",
          header: "",
          width: "w-[130px]",
          align: "right" as const,
          render: (a: Account) => (
            <Button variant="ghost" size="sm" onClick={() => setToDisconnect(a)} className="text-red-600 hover:bg-red-50">
              Déconnecter
            </Button>
          ),
        }]
      : []),
  ];

  return (
    <div className="flex flex-col gap-4 pb-8">
      <PageHeader
        title="Comptes sociaux"
        description={quota ? (quota.limit === null ? `${quota.used} compte(s) connecté(s) — illimité avec votre offre` : `${quota.used} / ${quota.limit} comptes utilisés avec votre offre`) : "Les comptes sur lesquels vos publications sont diffusées."}
        actions={
          isAdmin && (
            <>
              <Button variant="secondary" onClick={() => sync.mutate()} loading={sync.isPending}>
                <RefreshCw className="size-3.5" />
                Synchroniser
              </Button>
              <Button variant="dark" onClick={() => setConnectOpen(true)}>
                <Plus className="size-3.5" />
                Connecter un compte
              </Button>
            </>
          )
        }
      />
      <div className="px-4 md:px-8">
        {accounts.isError ? (
          <ErrorState error={accounts.error} onRetry={() => accounts.refetch()} />
        ) : (
          <DataTable
            columns={columns}
            rows={accounts.data ?? []}
            rowKey={(a) => a._id}
            loading={accounts.isPending}
            empty={
              <EmptyState
                icon={Link2}
                title="Aucun compte connecté"
                description={isAdmin ? "Connectez LinkedIn, Instagram, Facebook, X ou TikTok pour publier automatiquement." : "Un administrateur de l'espace doit connecter les comptes sociaux."}
                action={isAdmin ? <Button variant="dark" onClick={() => setConnectOpen(true)}>Connecter un compte</Button> : undefined}
              />
            }
          />
        )}
      </div>
      {connectOpen && <ChoosePlatformModal onClose={() => setConnectOpen(false)} />}
      {toDisconnect && (
        <ConfirmDialog
          danger
          title={`Déconnecter ${toDisconnect.handle} ?`}
          message="Les publications planifiées sur ce compte ne seront plus diffusées."
          confirmLabel="Déconnecter"
          loading={disconnect.isPending}
          onConfirm={() => disconnect.mutate(toDisconnect._id)}
          onClose={() => setToDisconnect(null)}
        />
      )}
    </div>
  );
}
