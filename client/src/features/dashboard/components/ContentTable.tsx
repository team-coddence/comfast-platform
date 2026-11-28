import { useEffect, useMemo, useState } from "react";
import { CalendarPlus, MoreHorizontal, Search } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { AddTaskModal, type TaskInput } from "@/features/dashboard/components/AddTaskModal";
import { ContentCard } from "@/features/dashboard/components/ContentCard";
import { ContentTableRow } from "@/features/dashboard/components/ContentTableRow";
import { GroupHeaderRow } from "@/features/dashboard/components/GroupHeaderRow";
import { listPosts } from "@/features/dashboard/api/dashboard.api";
import { usePostMutations } from "@/features/dashboard/hooks/usePostMutations";
import { toPlanningItem } from "@/features/dashboard/utils";
import { fromServerPlatforms, toServerPlatforms } from "@/lib/platforms";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Skeleton } from "@/components/ui/Skeleton";
import { useToast } from "@/components/ui/useToast";
import { EmptyState } from "@/components/shared/EmptyState";
import { ErrorState } from "@/components/shared/ErrorState";
import { errorMessage } from "@/lib/axios";
import type { Post } from "@/types/api";

const COLUMNS = ["Contenu", "Date", "Heure", "Réseau social", "Statut"];

interface ContentTableProps {
  label: string;
  /** Statuts affichés, séparés par des virgules (filtre de l'API). */
  statuses: string;
  uppercase?: boolean;
  defaultOpen?: boolean;
  /** Bouton « Ajouter une tâche » (groupe des publications à venir). */
  allowAdd?: boolean;
  /** Les plus récentes d'abord (publications passées). */
  newestFirst?: boolean;
  canEdit?: boolean;
}

const toInput = ({ title, content, at, platforms, draft }: TaskInput) => ({
  title,
  content: content || title,
  scheduledFor: at.toISOString(),
  platforms: toServerPlatforms(platforms),
  status: draft ? ("draft" as const) : ("scheduled" as const),
});

export function ContentTable({ label, statuses, uppercase, defaultOpen = true, allowAdd, newestFirst, canEdit = true }: ContentTableProps) {
  const toast = useToast();
  const { create, update, remove } = usePostMutations();
  const [addOpen, setAddOpen] = useState(false);
  const [selected, setSelected] = useState<Post | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<Post | null>(null);
  const [highlightedId, setHighlightedId] = useState<string | null>(null);
  const [open, setOpen] = useState(defaultOpen);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");

  const posts = useQuery({ queryKey: ["posts", statuses], queryFn: () => listPosts({ status: statuses, page_size: 200 }) });

  const items = useMemo(
    () =>
      (posts.data?.results ?? [])
        .map(toPlanningItem)
        .filter((item) => item.title.toLowerCase().includes(query.toLowerCase()))
        .sort((a, b) => (newestFirst ? b.at - a.at : a.at - b.at)),
    [posts.data, query, newestFirst],
  );

  const byId = useMemo(() => new Map((posts.data?.results ?? []).map((post) => [post._id, post])), [posts.data]);

  const handleAdd = async (input: TaskInput) => {
    const post = await create.mutateAsync(toInput(input));
    toast.success(input.draft ? "Brouillon enregistré." : "Contenu planifié.");
    setQuery("");
    setOpen(true);
    setAddOpen(false);
    setHighlightedId(post._id);
  };

  const handleUpdate = async (input: TaskInput) => {
    if (!selected) return;
    await update.mutateAsync({ id: selected._id, input: toInput(input) });
    toast.success("Contenu modifié.");
    setSelected(null);
  };

  const handleDelete = async () => {
    if (!confirmDelete) return;
    try {
      await remove.mutateAsync(confirmDelete._id);
      toast.success("Contenu supprimé.");
      setConfirmDelete(null);
      setSelected(null);
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  // Une fois la ligne rendue à sa place chronologique, on la centre à l'écran puis on retire la surbrillance.
  // Le tableau (md+) et la liste de cartes (mobile) sont tous deux dans le DOM : on cible celui qui est affiché.
  useEffect(() => {
    if (!highlightedId) return;
    [`task-${highlightedId}`, `task-card-${highlightedId}`]
      .map((elementId) => document.getElementById(elementId))
      .find((element) => element?.offsetParent)
      ?.scrollIntoView({ block: "center", behavior: "smooth" });
    const timer = setTimeout(() => setHighlightedId(null), 2500);
    return () => clearTimeout(timer);
  }, [highlightedId, items]);

  const select = (id: string) => () => setSelected(byId.get(id) ?? null);
  const emptyLabel = query ? `Aucun contenu ne correspond à « ${query} ».` : null;

  return (
    <div className="flex flex-col px-4 md:px-8">
      <div className="flex items-center justify-between gap-2">
        <GroupHeaderRow label={label} count={posts.data?.count ?? 0} collapsed={!open} onToggle={() => setOpen((o) => !o)} uppercase={uppercase} />
        <div className="flex items-center gap-2">
          {searchOpen ? (
            <input
              autoFocus
              type="search"
              value={query}
              aria-label="Rechercher un contenu"
              onChange={(event) => setQuery(event.target.value)}
              onBlur={() => !query && setSearchOpen(false)}
              placeholder="Rechercher un contenu..."
              className="h-6 w-28 rounded border border-gray-200 px-2 text-[11px] text-gray-900 outline-none sm:w-40"
            />
          ) : (
            <button type="button" onClick={() => setSearchOpen(true)} aria-label="Rechercher" className="text-gray-500 hover:text-gray-900">
              <Search className="size-3.5" />
            </button>
          )}
          {allowAdd && canEdit && (
            <div className="flex items-center overflow-hidden rounded border border-gray-200 bg-white">
              <button
                type="button"
                onClick={() => setAddOpen(true)}
                className="px-2 py-1 text-[11px] font-semibold text-gray-900 hover:bg-gray-50"
              >
                Ajouter une tâche
              </button>
              <button type="button" aria-label="Plus d'options" className="border-l border-gray-200 p-1 hover:bg-gray-50">
                <MoreHorizontal className="size-2.5 text-gray-500" />
              </button>
            </div>
          )}
        </div>
      </div>

      {open && posts.isPending && (
        <div className="mt-2 flex flex-col border-t border-gray-200">
          {Array.from({ length: 3 }).map((_, index) => (
            <div key={index} className="flex h-[53px] items-center gap-3 border-b border-gray-200 px-3.5">
              <Skeleton className="size-[25px] shrink-0 rounded-full" />
              <Skeleton className="h-4 w-64 min-w-0 shrink" />
              <Skeleton className="ml-auto h-6 w-16 shrink-0 rounded-full" />
            </div>
          ))}
        </div>
      )}

      {open && posts.isError && (
        <div className="mt-2">
          <ErrorState error={posts.error} onRetry={() => posts.refetch()} />
        </div>
      )}

      {open && posts.isSuccess && posts.data.count === 0 && (
        <div className="mt-2">
          <EmptyState
            icon={CalendarPlus}
            title={allowAdd ? "Aucune publication planifiée" : "Aucune publication pour le moment"}
            description={allowAdd ? "Planifiez votre premier contenu : il sera publié automatiquement à l'heure choisie." : "Les publications mises en ligne apparaîtront ici."}
            action={
              allowAdd && canEdit ? (
                <button type="button" onClick={() => setAddOpen(true)} className="rounded-md bg-gray-900 px-3.5 py-2 text-[13px] font-semibold text-white hover:bg-gray-800">
                  Planifier un contenu
                </button>
              ) : undefined
            }
          />
        </div>
      )}

      {open && posts.isSuccess && posts.data.count > 0 && (
        <>
          <ul className="mt-2 border-t border-gray-200 md:hidden">
            {items.map((item) => (
              <ContentCard key={item.id} {...item} highlighted={item.id === highlightedId} onSelect={select(item.id)} />
            ))}
            {emptyLabel && items.length === 0 && <li className="px-1 py-6 text-center text-[13px] text-gray-400">{emptyLabel}</li>}
          </ul>

          <div className="hidden overflow-x-auto md:block">
            <table className="w-full table-fixed text-left">
              <colgroup>
                <col />
                <col className="w-[110px]" />
                <col className="w-[90px]" />
                <col className="w-[170px]" />
                <col className="w-[110px]" />
              </colgroup>
              <thead>
                <tr className="h-[46px] border-y border-gray-200 text-[12px] font-medium text-gray-500">
                  {COLUMNS.map((column) => (
                    <th key={column} scope="col" className="px-3.5 font-medium">
                      {column}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <ContentTableRow key={item.id} {...item} highlighted={item.id === highlightedId} onSelect={select(item.id)} />
                ))}
                {emptyLabel && items.length === 0 && (
                  <tr>
                    <td colSpan={COLUMNS.length} className="px-3.5 py-6 text-center text-[13px] text-gray-400">
                      {emptyLabel}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </>
      )}

      {addOpen && <AddTaskModal onClose={() => setAddOpen(false)} onSubmit={handleAdd} />}
      {selected && (
        <AddTaskModal
          key={selected._id}
          onClose={() => setSelected(null)}
          onSubmit={handleUpdate}
          readOnly={!canEdit || selected.status === "published"}
          onDelete={canEdit ? () => setConfirmDelete(selected) : undefined}
          initial={{
            title: selected.title ?? "",
            content: selected.content,
            at: new Date(selected.scheduledFor),
            platforms: fromServerPlatforms(selected.platforms),
          }}
        />
      )}
      {confirmDelete && (
        <ConfirmDialog
          danger
          title="Supprimer ce contenu ?"
          message={
            confirmDelete.status === "published"
              ? "Il sera retiré de Comfast, mais restera en ligne sur les réseaux sociaux."
              : "Il ne sera pas publié. Cette action est irréversible."
          }
          confirmLabel="Supprimer"
          loading={remove.isPending}
          onConfirm={handleDelete}
          onClose={() => setConfirmDelete(null)}
        />
      )}
    </div>
  );
}
