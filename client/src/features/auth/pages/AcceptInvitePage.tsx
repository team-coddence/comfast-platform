import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AuthLayout } from "@/components/shared/AuthLayout";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { useToast } from "@/components/ui/useToast";
import { FormAlert } from "@/features/auth/components/FormAlert";
import { useAuth } from "@/features/auth/useAuth";
import { acceptInvitation, previewInvitation } from "@/features/workspaces/workspaces.api";
import { ROLE_LABELS } from "@/features/workspaces/useWorkspace";
import { errorMessage } from "@/lib/axios";
import { session } from "@/lib/session";
import { formatDate } from "@/lib/format";

export function AcceptInvitePage() {
  const { token = "" } = useParams();
  const { user, initializing } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [accepting, setAccepting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const preview = useQuery({ queryKey: ["invitation", token], queryFn: () => previewInvitation(token), retry: false });

  const next = encodeURIComponent(`/invite/${token}`);

  const handleAccept = async () => {
    setAccepting(true);
    setError(null);
    try {
      const result = await acceptInvitation(token);
      session.setWorkspaceId(result.workspace._id);
      await queryClient.invalidateQueries({ queryKey: ["workspaces"] });
      toast.success(`Vous avez rejoint « ${result.workspace.name} ».`);
      navigate("/dashboard", { replace: true });
    } catch (caught) {
      setError(errorMessage(caught));
      setAccepting(false);
    }
  };

  return (
    <AuthLayout title="Invitation">
      {preview.isPending || initializing ? (
        <div className="flex flex-col gap-3">
          <Skeleton className="h-5 w-3/4" />
          <Skeleton className="h-4 w-1/2" />
        </div>
      ) : preview.isError ? (
        <div className="flex flex-col gap-4">
          <FormAlert message={errorMessage(preview.error)} />
          <Link to="/" className="text-center text-[13px] font-semibold text-gray-900 hover:underline">
            Retour à l'accueil
          </Link>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          <p className="text-[14px] text-gray-700">
            <span className="font-semibold text-gray-900">{preview.data.inviterName}</span> vous invite à rejoindre{" "}
            <span className="font-semibold text-gray-900">« {preview.data.workspaceName} »</span> en tant que{" "}
            {ROLE_LABELS[preview.data.role as keyof typeof ROLE_LABELS]?.toLowerCase() ?? preview.data.role}.
          </p>
          <p className="text-[12px] text-gray-500">
            Invitation envoyée à {preview.data.invitedEmail}, valable jusqu'au {formatDate(preview.data.expiresAt)}.
          </p>
          <FormAlert message={error} />
          {user ? (
            <Button onClick={handleAccept} loading={accepting} className="w-full py-2.5">
              Rejoindre l'espace de travail
            </Button>
          ) : (
            <div className="flex flex-col gap-2">
              <Link to={`/register?next=${next}`} className="rounded-md bg-[#01af3e] py-2.5 text-center text-[13px] font-semibold text-white hover:bg-[#019636]">
                Créer un compte pour accepter
              </Link>
              <Link to={`/login?next=${next}`} className="rounded-md border border-gray-200 py-2.5 text-center text-[13px] font-semibold text-gray-900 hover:bg-gray-50">
                J'ai déjà un compte
              </Link>
            </div>
          )}
        </div>
      )}
    </AuthLayout>
  );
}
