import { useState } from "react";
import type { FormEvent } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { PageHeader } from "@/components/shared/PageHeader";
import { ErrorState } from "@/components/shared/ErrorState";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/Field";
import { Skeleton } from "@/components/ui/Skeleton";
import { useToast } from "@/components/ui/useToast";
import { useAuth } from "@/features/auth/useAuth";
import { SettingsCard } from "@/features/settings/components/SettingsCard";
import { getSystemStatus, sendTestEmail } from "@/features/admin/admin.api";
import { errorMessage } from "@/lib/axios";

export function AdminSystemPage() {
  const { user } = useAuth();
  const toast = useToast();
  const [to, setTo] = useState(user?.email ?? "");
  const status = useQuery({ queryKey: ["admin", "system"], queryFn: getSystemStatus });

  const test = useMutation({
    mutationFn: () => sendTestEmail(to),
    onSuccess: (result) => toast.success(result.message),
    onError: (error) => toast.error(errorMessage(error)),
  });

  const handleTest = (event: FormEvent) => {
    event.preventDefault();
    test.mutate();
  };

  return (
    <div className="flex flex-col gap-4 pb-8">
      <PageHeader title="Configuration" description="Services branchés sur cette installation. Les valeurs se règlent dans server/.env." />
      <div className="flex flex-col gap-4 px-4 md:px-8">
        {status.isPending ? (
          <Skeleton className="h-[320px]" />
        ) : status.isError ? (
          <ErrorState error={status.error} onRetry={() => status.refetch()} />
        ) : (
          <>
            <SettingsCard title="Services">
              <ul className="flex flex-col divide-y divide-gray-100">
                <li className="flex items-center justify-between gap-3 py-2.5 text-[13px]">
                  <span className="font-medium text-gray-900">Base de données</span>
                  {status.data.database === "ok" ? <Badge tone="green" dot>Opérationnelle</Badge> : <Badge tone="red" dot>Injoignable</Badge>}
                </li>
                {status.data.services.map((service) => (
                  <li key={service.id} className="flex flex-col gap-1 py-2.5 text-[13px] sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex flex-col">
                      <span className="font-medium text-gray-900">{service.label}</span>
                      {!service.configured && service.disables && <span className="text-[11px] text-gray-400">Désactivé : {service.disables}</span>}
                    </div>
                    {service.configured ? <Badge tone="green" dot>Configuré</Badge> : service.required ? <Badge tone="red" dot>Manquant</Badge> : <Badge dot>Non configuré</Badge>}
                  </li>
                ))}
              </ul>
            </SettingsCard>
            <form onSubmit={handleTest}>
              <SettingsCard
                title="E-mails (SMTP)"
                description={
                  status.data.email.configured
                    ? "Envoyez un e-mail de test pour vérifier la configuration."
                    : "Le SMTP n'est pas configuré : renseignez SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD et EMAIL_FROM dans server/.env, puis redémarrez l'API."
                }
                footer={<Button type="submit" variant="dark" loading={test.isPending} disabled={!status.data.email.configured || !to}>Envoyer un e-mail de test</Button>}
              >
                <div className="max-w-md">
                  <TextField label="Destinataire" type="email" value={to} onChange={(e) => setTo(e.target.value)} />
                </div>
              </SettingsCard>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
