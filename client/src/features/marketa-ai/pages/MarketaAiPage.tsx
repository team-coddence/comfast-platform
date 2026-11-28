import { useState } from "react";
import type { FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Copy, Sparkles } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader";
import { EmptyState } from "@/components/shared/EmptyState";
import { ErrorState } from "@/components/shared/ErrorState";
import { Button } from "@/components/ui/Button";
import { SelectField, TextAreaField } from "@/components/ui/Field";
import { Skeleton } from "@/components/ui/Skeleton";
import { useToast } from "@/components/ui/useToast";
import { AddTaskModal, type TaskInput } from "@/features/dashboard/components/AddTaskModal";
import { usePostMutations } from "@/features/dashboard/hooks/usePostMutations";
import { generatePost, listGenerations } from "@/features/marketa-ai/api/marketa.api";
import { hasRole, useWorkspace } from "@/features/workspaces/useWorkspace";
import { toServerPlatforms } from "@/lib/platforms";
import { errorMessage } from "@/lib/axios";
import { formatRelative } from "@/lib/format";
import type { Generation } from "@/types/api";

const TONES = ["professionnel", "chaleureux", "inspirant", "humoristique", "informatif"];

export function MarketaAiPage() {
  const toast = useToast();
  const queryClient = useQueryClient();
  const { current } = useWorkspace();
  const canGenerate = hasRole(current?.role, "editor");
  const { create } = usePostMutations();
  const [prompt, setPrompt] = useState("");
  const [tone, setTone] = useState(TONES[0]);
  const [generateImage, setGenerateImage] = useState(false);
  // Créneau proposé par défaut : dans une heure, figé au moment du clic sur « Planifier ».
  const [toSchedule, setToSchedule] = useState<{ generation: Generation; at: Date } | null>(null);

  const history = useQuery({ queryKey: ["generations"], queryFn: listGenerations });
  const generate = useMutation({
    mutationFn: () => generatePost({ prompt, tone, generateImage }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["generations"] });
      queryClient.invalidateQueries({ queryKey: ["subscription"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard-stats"] });
      toast.success("Publication générée.");
    },
  });

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    generate.mutate();
  };

  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success("Texte copié.");
    } catch {
      toast.error("Copie impossible.");
    }
  };

  const schedule = async (input: TaskInput) => {
    await create.mutateAsync({
      title: input.title,
      content: input.content || input.title,
      platforms: toServerPlatforms(input.platforms),
      scheduledFor: input.at.toISOString(),
      status: input.draft ? "draft" : "scheduled",
    });
    toast.success("Publication planifiée.");
    setToSchedule(null);
  };

  return (
    <div className="flex flex-col gap-4 pb-8">
      <PageHeader title="Marketa AI" description="Décrivez votre idée : Marketa AI rédige la publication, avec ses hashtags." />
      <div className="grid grid-cols-1 gap-4 px-4 md:px-8 xl:grid-cols-[minmax(0,420px)_minmax(0,1fr)]">
        <form onSubmit={handleSubmit} className="flex flex-col gap-4 self-start rounded-md border border-gray-200 bg-white p-5">
          <TextAreaField
            label="Votre idée"
            rows={5}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Ex. : annoncer notre atelier gratuit sur le marketing digital samedi à Porto-Novo"
            disabled={!canGenerate}
          />
          <SelectField label="Ton" value={tone} onChange={(e) => setTone(e.target.value)} disabled={!canGenerate}>
            {TONES.map((value) => (
              <option key={value} value={value}>{value[0].toUpperCase() + value.slice(1)}</option>
            ))}
          </SelectField>
          <label className="flex items-center gap-2 text-[13px] text-gray-700">
            <input type="checkbox" checked={generateImage} onChange={(e) => setGenerateImage(e.target.checked)} className="size-4" disabled={!canGenerate} />
            Générer aussi une image (plus long)
          </label>
          {generate.isError && <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-[13px] text-red-700">{errorMessage(generate.error)}</p>}
          <Button type="submit" variant="primary" loading={generate.isPending} disabled={!prompt.trim() || !canGenerate} className="py-2.5">
            <Sparkles className="size-3.5" />
            {generate.isPending ? "Génération…" : "Générer"}
          </Button>
          {!canGenerate && <p className="text-[12px] text-gray-500">Votre rôle de lecteur ne permet pas de générer de contenu.</p>}
        </form>

        <section className="flex min-w-0 flex-col gap-3">
          <h2 className="font-sans text-[15px] font-semibold text-gray-900">Générations récentes</h2>
          {history.isPending ? (
            <div className="flex flex-col gap-3">
              {Array.from({ length: 2 }).map((_, index) => <Skeleton key={index} className="h-[140px]" />)}
            </div>
          ) : history.isError ? (
            <ErrorState error={history.error} onRetry={() => history.refetch()} />
          ) : history.data.length === 0 ? (
            <EmptyState icon={Sparkles} title="Aucune génération pour le moment" description="Vos textes générés apparaîtront ici, prêts à être planifiés." />
          ) : (
            history.data.map((generation) => (
              <article key={generation._id} className="flex flex-col gap-3 rounded-md border border-gray-200 bg-white p-4">
                <div className="flex items-center justify-between gap-3 text-[11px] text-gray-400">
                  <span className="truncate">« {generation.prompt} »{generation.tone ? ` · ${generation.tone}` : ""}</span>
                  <span className="shrink-0">{formatRelative(generation.createdAt)}</span>
                </div>
                {generation.mediaUrl && <img src={generation.mediaUrl} alt="" className="max-h-64 w-full rounded-md object-cover" />}
                <p className="whitespace-pre-line text-[14px] text-gray-800">{generation.content}</p>
                <div className="flex justify-end gap-2">
                  <Button variant="secondary" size="sm" onClick={() => copy(generation.content)}>
                    <Copy className="size-3.5" />
                    Copier
                  </Button>
                  {canGenerate && <Button variant="dark" size="sm" onClick={() => setToSchedule({ generation, at: new Date(Date.now() + 60 * 60 * 1000) })}>Planifier</Button>}
                </div>
              </article>
            ))
          )}
        </section>
      </div>
      {toSchedule && (
        <AddTaskModal
          onClose={() => setToSchedule(null)}
          onSubmit={schedule}
          initial={{ title: toSchedule.generation.prompt.slice(0, 120), content: toSchedule.generation.content, at: toSchedule.at, platforms: [] }}
        />
      )}
    </div>
  );
}
