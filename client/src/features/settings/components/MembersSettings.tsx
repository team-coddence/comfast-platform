import { useState } from "react";
import type { FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Copy, Users } from "lucide-react";
import { DataTable, type Column } from "@/components/shared/DataTable";
import { EmptyState } from "@/components/shared/EmptyState";
import { ErrorState } from "@/components/shared/ErrorState";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { SelectField, TextField } from "@/components/ui/Field";
import { useToast } from "@/components/ui/useToast";
import { useAuth } from "@/features/auth/useAuth";
import { SettingsCard } from "@/features/settings/components/SettingsCard";
import { createInvitation, listInvitations, listMembers, removeMember, revokeInvitation, updateMemberRole } from "@/features/workspaces/workspaces.api";
import { hasRole, ROLE_LABELS, useWorkspace } from "@/features/workspaces/useWorkspace";
import { ApiError, errorMessage } from "@/lib/axios";
import { formatDate } from "@/lib/format";
import type { Invitation, Member, Role } from "@/types/api";

const INVITABLE: Exclude<Role, "owner">[] = ["editor", "viewer", "admin"];

export function InviteForm({ workspaceId, onInvited }: { workspaceId: string; onInvited?: () => void }) {
  const toast = useToast();
  const queryClient = useQueryClient();
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<Exclude<Role, "owner">>("editor");
  const [link, setLink] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const invite = useMutation({
    mutationFn: () => createInvitation(workspaceId, { email, role }),
    onSuccess: (result) => {
      setLink(result.inviteUrl);
      setEmail("");
      queryClient.invalidateQueries({ queryKey: ["invitations", workspaceId] });
      queryClient.invalidateQueries({ queryKey: ["subscription"] });
      toast.success(result.emailSent ? "Invitation envoyée par e-mail." : "Invitation créée. Partagez le lien ci-dessous.");
      onInvited?.();
    },
  });

  const fieldError = invite.error instanceof ApiError && invite.error.code === "validation_error" ? invite.error.message : undefined;
  const generalError = invite.error && !fieldError ? errorMessage(invite.error) : null;

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    setLink(null);
    invite.mutate();
  };

  const copy = async () => {
    if (!link) return;
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error("Copie impossible : sélectionnez le lien manuellement.");
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <form onSubmit={handleSubmit} className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="flex-1">
          <TextField label="Adresse e-mail" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="collegue@entreprise.bj" error={fieldError} />
        </div>
        <div className="sm:w-[170px]">
          <SelectField label="Rôle" value={role} onChange={(e) => setRole(e.target.value as Exclude<Role, "owner">)}>
            {INVITABLE.map((value) => (
              <option key={value} value={value}>{ROLE_LABELS[value]}</option>
            ))}
          </SelectField>
        </div>
        <Button type="submit" variant="primary" loading={invite.isPending} disabled={!email} className="py-2.5">
          Inviter
        </Button>
      </form>
      {generalError && <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-[13px] text-red-700">{generalError}</p>}
      {link && (
        <div className="flex items-center gap-2 rounded-md border border-dashed border-gray-200 bg-gray-50 p-2">
          <input readOnly value={link} aria-label="Lien d'invitation" onFocus={(e) => e.target.select()} className="min-w-0 flex-1 bg-transparent px-1 text-[12px] text-gray-600 outline-none" />
          <Button variant="secondary" size="sm" onClick={copy}>
            {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
            {copied ? "Copié !" : "Copier"}
          </Button>
        </div>
      )}
    </div>
  );
}

export function MembersSettings() {
  const { user } = useAuth();
  const { current } = useWorkspace();
  const toast = useToast();
  const queryClient = useQueryClient();
  const [toRemove, setToRemove] = useState<Member | null>(null);
  const workspaceId = current?._id ?? "";
  const isAdmin = hasRole(current?.role, "admin");

  const members = useQuery({ queryKey: ["members", workspaceId], queryFn: () => listMembers(workspaceId), enabled: Boolean(workspaceId) });
  const invitations = useQuery({ queryKey: ["invitations", workspaceId], queryFn: () => listInvitations(workspaceId), enabled: Boolean(workspaceId) && isAdmin });

  const onError = (error: unknown) => toast.error(errorMessage(error));
  const refreshMembers = () => queryClient.invalidateQueries({ queryKey: ["members", workspaceId] });

  const changeRole = useMutation({
    mutationFn: ({ userId, role }: { userId: string; role: string }) => updateMemberRole(workspaceId, userId, role),
    onSuccess: () => { refreshMembers(); toast.success("Rôle modifié."); },
    onError,
  });
  const remove = useMutation({
    mutationFn: (userId: string) => removeMember(workspaceId, userId),
    onSuccess: () => { refreshMembers(); queryClient.invalidateQueries({ queryKey: ["subscription"] }); toast.success("Membre retiré."); setToRemove(null); },
    onError,
  });
  const revoke = useMutation({
    mutationFn: (inviteId: string) => revokeInvitation(workspaceId, inviteId),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["invitations", workspaceId] }); toast.success("Invitation révoquée."); },
    onError,
  });

  const memberColumns: Column<Member>[] = [
    {
      key: "member",
      header: "Membre",
      render: (m) => (
        <div className="flex items-center gap-2.5">
          <Avatar name={m.user?.name ?? "?"} src={m.user?.avatarUrl ?? undefined} size="sm" />
          <div className="flex min-w-0 flex-col">
            <span className="truncate font-semibold text-gray-900">{m.user ? m.user.name : "Utilisateur supprimé"}{m.user?._id === user?._id ? " (vous)" : ""}</span>
            <span className="truncate text-[11px] text-gray-400">{m.user?.email}</span>
          </div>
        </div>
      ),
    },
    {
      key: "role",
      header: "Rôle",
      width: "w-[180px]",
      render: (m) =>
        isAdmin && m.role !== "owner" && m.user && m.user._id !== user?._id ? (
          <select
            value={m.role}
            aria-label={`Rôle de ${m.user.name}`}
            onChange={(e) => changeRole.mutate({ userId: m.user!._id, role: e.target.value })}
            className="rounded-md border border-gray-200 bg-white px-2 py-1 text-[12px] text-gray-700 outline-none"
          >
            {INVITABLE.map((value) => (
              <option key={value} value={value}>{ROLE_LABELS[value]}</option>
            ))}
          </select>
        ) : (
          <Badge tone={m.role === "owner" ? "dark" : "gray"}>{ROLE_LABELS[m.role]}</Badge>
        ),
    },
    { key: "joined", header: "Membre depuis", width: "w-[140px]", render: (m) => formatDate(m.joinedAt) },
    ...(isAdmin
      ? [{
          key: "actions",
          header: "",
          width: "w-[110px]",
          align: "right" as const,
          render: (m: Member) =>
            m.role !== "owner" && m.user && m.user._id !== user?._id ? (
              <Button variant="ghost" size="sm" onClick={() => setToRemove(m)} className="text-red-600 hover:bg-red-50">Retirer</Button>
            ) : null,
        }]
      : []),
  ];

  const pending = (invitations.data ?? []).filter((invitation) => invitation.status === "pending");
  const inviteColumns: Column<Invitation>[] = [
    { key: "email", header: "Adresse", render: (i) => <span className="font-medium text-gray-900">{i.email}</span> },
    { key: "role", header: "Rôle", width: "w-[140px]", render: (i) => ROLE_LABELS[i.role] },
    { key: "expires", header: "Expire le", width: "w-[140px]", render: (i) => (i.isExpired ? <Badge tone="red">Expirée</Badge> : formatDate(i.expiresAt)) },
    { key: "actions", header: "", width: "w-[110px]", align: "right", render: (i) => <Button variant="ghost" size="sm" onClick={() => revoke.mutate(i._id)}>Révoquer</Button> },
  ];

  return (
    <div className="flex flex-col gap-4">
      {isAdmin && workspaceId && (
        <SettingsCard title="Inviter quelqu'un" description={`Les personnes invitées rejoignent « ${current?.name} ».`}>
          <InviteForm workspaceId={workspaceId} />
        </SettingsCard>
      )}
      <SettingsCard title="Membres" description={current ? `Espace de travail « ${current.name} »` : undefined}>
        {members.isError ? (
          <ErrorState error={members.error} onRetry={() => members.refetch()} />
        ) : (
          <DataTable columns={memberColumns} rows={members.data ?? []} rowKey={(m) => m._id} loading={members.isPending} empty={<EmptyState icon={Users} title="Aucun membre" />} />
        )}
      </SettingsCard>
      {isAdmin && pending.length > 0 && (
        <SettingsCard title="Invitations en attente">
          <DataTable columns={inviteColumns} rows={pending} rowKey={(i) => i._id} />
        </SettingsCard>
      )}
      {toRemove && (
        <ConfirmDialog
          danger
          title={`Retirer ${toRemove.user?.name ?? "ce membre"} ?`}
          message="Cette personne n'aura plus accès à l'espace de travail. Ses publications restent en place."
          confirmLabel="Retirer"
          loading={remove.isPending}
          onConfirm={() => toRemove.user && remove.mutate(toRemove.user._id)}
          onClose={() => setToRemove(null)}
        />
      )}
    </div>
  );
}
