import { useState } from "react";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Users } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader";
import { DataTable, type Column } from "@/components/shared/DataTable";
import { EmptyState } from "@/components/shared/EmptyState";
import { ErrorState } from "@/components/shared/ErrorState";
import { Pagination } from "@/components/shared/Pagination";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { SearchInput } from "@/components/ui/SearchInput";
import { useToast } from "@/components/ui/useToast";
import { useAuth } from "@/features/auth/useAuth";
import { listAdminUsers, updateAdminUser, type AdminUser } from "@/features/admin/admin.api";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { errorMessage } from "@/lib/axios";
import { formatDate, formatRelative } from "@/lib/format";

const PAGE_SIZE = 20;

type PendingAction = { user: AdminUser; change: { status?: string; role?: string }; title: string; message: string; label: string; danger?: boolean };

export function AdminUsersPage() {
  const { user: me } = useAuth();
  const toast = useToast();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [pending, setPending] = useState<PendingAction | null>(null);
  const debouncedSearch = useDebouncedValue(search, 300);

  const users = useQuery({
    queryKey: ["admin", "users", debouncedSearch, status, page],
    queryFn: () => listAdminUsers({ search: debouncedSearch || undefined, status: status || undefined, page, page_size: PAGE_SIZE }),
    placeholderData: keepPreviousData,
  });

  const update = useMutation({
    mutationFn: ({ id, change }: { id: string; change: { status?: string; role?: string } }) => updateAdminUser(id, change),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin"] });
      toast.success("Utilisateur mis à jour.");
      setPending(null);
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const columns: Column<AdminUser>[] = [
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
    { key: "role", header: "Rôle", width: "w-[130px]", render: (u) => (u.role === "superadmin" ? <Badge tone="dark">Super-admin</Badge> : <Badge>Utilisateur</Badge>) },
    { key: "status", header: "Statut", width: "w-[120px]", render: (u) => (u.status === "active" ? <Badge tone="green" dot>Actif</Badge> : <Badge tone="red" dot>Suspendu</Badge>) },
    { key: "workspaces", header: "Espaces", width: "w-[90px]", render: (u) => u.workspaceCount },
    { key: "login", header: "Dernière connexion", width: "w-[160px]", render: (u) => (u.lastLoginAt ? formatRelative(u.lastLoginAt) : "—") },
    { key: "created", header: "Inscrit le", width: "w-[120px]", render: (u) => formatDate(u.createdAt) },
    {
      key: "actions",
      header: "",
      width: "w-[220px]",
      align: "right",
      render: (u) =>
        u._id === me?._id ? (
          <span className="text-[12px] text-gray-400">Vous</span>
        ) : (
          <div className="flex justify-end gap-1">
            <Button
              variant="ghost"
              size="sm"
              onClick={() =>
                setPending(
                  u.role === "superadmin"
                    ? { user: u, change: { role: "user" }, title: `Retirer les droits de ${u.name} ?`, message: "Cette personne n'aura plus accès au back-office.", label: "Retirer les droits" }
                    : { user: u, change: { role: "superadmin" }, title: `Nommer ${u.name} super-admin ?`, message: "Cette personne pourra gérer les utilisateurs, les offres et les abonnements de toute la plateforme.", label: "Nommer super-admin" },
                )
              }
            >
              {u.role === "superadmin" ? "Rétrograder" : "Promouvoir"}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className={u.status === "active" ? "text-red-600 hover:bg-red-50" : ""}
              onClick={() =>
                setPending(
                  u.status === "active"
                    ? { user: u, change: { status: "suspended" }, title: `Suspendre ${u.name} ?`, message: "Ses sessions sont fermées immédiatement et la connexion lui est refusée.", label: "Suspendre", danger: true }
                    : { user: u, change: { status: "active" }, title: `Réactiver ${u.name} ?`, message: "Cette personne pourra de nouveau se connecter.", label: "Réactiver" },
                )
              }
            >
              {u.status === "active" ? "Suspendre" : "Réactiver"}
            </Button>
          </div>
        ),
    },
  ];

  return (
    <div className="flex flex-col gap-4 pb-8">
      <PageHeader title="Utilisateurs" description={users.data ? `${users.data.count} utilisateur(s)` : "Tous les comptes de la plateforme."} />
      <div className="flex flex-col gap-3 px-4 md:px-8">
        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="sm:w-[320px]">
            <SearchInput
              value={search}
              aria-label="Rechercher un utilisateur"
              placeholder="Nom ou adresse e-mail"
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
          </div>
          <select
            value={status}
            aria-label="Filtrer par statut"
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            className="h-9 rounded-lg border border-gray-200 bg-white px-3 text-sm text-gray-700 outline-none"
          >
            <option value="">Tous les statuts</option>
            <option value="active">Actifs</option>
            <option value="suspended">Suspendus</option>
          </select>
        </div>
        {users.isError ? (
          <ErrorState error={users.error} onRetry={() => users.refetch()} />
        ) : (
          <>
            <DataTable
              columns={columns}
              rows={users.data?.results ?? []}
              rowKey={(u) => u._id}
              loading={users.isPending}
              empty={<EmptyState icon={Users} title="Aucun utilisateur trouvé" description={search ? `Aucun résultat pour « ${search} ».` : undefined} />}
            />
            {users.data && <Pagination page={page} pageSize={PAGE_SIZE} count={users.data.count} onChange={setPage} />}
          </>
        )}
      </div>
      {pending && (
        <ConfirmDialog
          title={pending.title}
          message={pending.message}
          confirmLabel={pending.label}
          danger={pending.danger}
          loading={update.isPending}
          onConfirm={() => update.mutate({ id: pending.user._id, change: pending.change })}
          onClose={() => setPending(null)}
        />
      )}
    </div>
  );
}
