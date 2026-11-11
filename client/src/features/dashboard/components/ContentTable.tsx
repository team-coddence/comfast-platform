import { useEffect, useMemo, useState } from "react";
import { MoreHorizontal, Search } from "lucide-react";
import { AddTaskModal } from "@/features/dashboard/components/AddTaskModal";
import { ContentTableRow } from "@/features/dashboard/components/ContentTableRow";
import { GroupHeaderRow } from "@/features/dashboard/components/GroupHeaderRow";
import { formatTaskDate, formatTaskTime } from "@/features/dashboard/utils";
import type { PlanningItem, PlatformKey } from "@/features/dashboard/types";
import avatarPlaceholder from "@/assets/avatar-placeholder.jpg";

// TODO: remplacer par les données réelles (src/features/dashboard/api/dashboard.api.ts)
const PLANNING_ITEMS: PlanningItem[] = [
  {
    id: "1",
    title: "David habia est un developpeur d'application esf djnjidu",
    handle: "post",
    avatar: avatarPlaceholder,
    at: new Date(2026, 3, 17, 15, 45).getTime(),
    date: "17 Avr. 2026",
    time: "03:45 PM",
    platforms: ["x", "instagram", "gallery", "linkedin"],
    status: "publie",
  },
  {
    id: "2",
    title: "David habia est un developpeur d'application esf djnjidu",
    handle: "post",
    avatar: avatarPlaceholder,
    at: new Date(2026, 3, 17, 15, 45).getTime(),
    date: "17 Avr. 2026",
    time: "03:45 PM",
    status: "planifie",
  },
  {
    id: "3",
    title: "David habia est un developpeur d'application esf djnjidu",
    handle: "post",
    avatar: avatarPlaceholder,
    at: new Date(2026, 3, 17, 15, 45).getTime(),
    date: "17 Avr. 2026",
    time: "03:45 PM",
    status: "echoue",
  },
];

const COLUMNS = ["Contenu", "Date", "Time", "Reseau social", "Status"];

export function ContentTable() {
  const [tasks, setTasks] = useState<PlanningItem[]>(PLANNING_ITEMS);
  const [addOpen, setAddOpen] = useState(false);
  const [highlightedId, setHighlightedId] = useState<string | null>(null);
  const [open, setOpen] = useState(true);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");

  const items = useMemo(
    () =>
      tasks
        .filter((item) => item.title.toLowerCase().includes(query.toLowerCase()))
        .sort((a, b) => a.at - b.at),
    [tasks, query],
  );

  const handleAdd = (input: { title: string; at: Date; platforms: PlatformKey[] }) => {
    const task: PlanningItem = {
      id: crypto.randomUUID(),
      title: input.title,
      handle: "post",
      avatar: avatarPlaceholder,
      at: input.at.getTime(),
      date: formatTaskDate(input.at),
      time: formatTaskTime(input.at),
      platforms: input.platforms.length ? input.platforms : undefined,
      status: "planifie",
    };
    setTasks((current) => [...current, task]);
    setQuery("");
    setOpen(true);
    setAddOpen(false);
    setHighlightedId(task.id);
  };

  // Une fois la ligne rendue à sa place chronologique, on la centre à l'écran puis on retire la surbrillance.
  useEffect(() => {
    if (!highlightedId) return;
    document.getElementById(`task-${highlightedId}`)?.scrollIntoView({ block: "center", behavior: "smooth" });
    const timer = setTimeout(() => setHighlightedId(null), 2500);
    return () => clearTimeout(timer);
  }, [highlightedId]);

  return (
    <div className="flex flex-col px-8">
      <div className="flex items-center justify-between">
        <GroupHeaderRow label="Planifié" count={tasks.length} collapsed={!open} onToggle={() => setOpen((o) => !o)} />
        <div className="flex items-center gap-2">
          {searchOpen ? (
            <input
              autoFocus
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onBlur={() => !query && setSearchOpen(false)}
              placeholder="Rechercher un contenu..."
              className="h-6 w-40 rounded border border-gray-200 px-2 text-[11px] text-gray-900 outline-none"
            />
          ) : (
            <button type="button" onClick={() => setSearchOpen(true)} aria-label="Rechercher" className="text-gray-500 hover:text-gray-900">
              <Search className="size-3.5" />
            </button>
          )}
          <div className="flex items-center overflow-hidden rounded border border-gray-200 bg-white">
            <button
              type="button"
              onClick={() => setAddOpen(true)}
              className="px-2 py-1 text-[11px] font-semibold text-gray-900 hover:bg-gray-50"
            >
              Add Tâche
            </button>
            <button type="button" aria-label="Plus d'options" className="border-l border-gray-200 p-1 hover:bg-gray-50">
              <MoreHorizontal className="size-2.5 text-gray-500" />
            </button>
          </div>
        </div>
      </div>

      {open && (
        <div className="overflow-x-auto">
          <table className="w-full table-fixed text-left">
            <colgroup>
              <col />
              <col className="w-[110px]" />
              <col className="w-[90px]" />
              <col className="w-[170px]" />
              <col className="w-[100px]" />
            </colgroup>
            <thead>
              <tr className="h-[46px] border-y border-gray-200 text-[12px] font-medium text-gray-500">
                {COLUMNS.map((column) => (
                  <th key={column} className="px-3.5 font-medium">
                    {column}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <ContentTableRow key={item.id} {...item} highlighted={item.id === highlightedId} />
              ))}
              {items.length === 0 && (
                <tr>
                  <td colSpan={COLUMNS.length} className="px-3.5 py-6 text-center text-[13px] text-gray-400">
                    Aucun contenu ne correspond à « {query} ».
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
      {addOpen && <AddTaskModal onClose={() => setAddOpen(false)} onSubmit={handleAdd} />}
    </div>
  );
}
