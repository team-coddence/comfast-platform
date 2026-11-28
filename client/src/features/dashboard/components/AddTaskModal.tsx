import { useState } from "react";
import { Trash2, X } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { PLATFORM_ICON, PLATFORM_LABEL } from "@/features/dashboard/components/platformIconMap";
import type { PlatformKey } from "@/features/dashboard/types";
import { PICKABLE_PLATFORMS } from "@/lib/platforms";
import { errorMessage } from "@/lib/axios";

export interface TaskInput {
  title: string;
  content: string;
  at: Date;
  platforms: PlatformKey[];
  draft: boolean;
}

interface AddTaskModalProps {
  onClose: () => void;
  onSubmit: (input: TaskInput) => Promise<void>;
  /** Mode édition : valeurs de départ, et bouton de suppression si `onDelete` est fourni. */
  initial?: Partial<TaskInput>;
  onDelete?: () => void;
  /** Publication déjà en ligne : lecture seule. */
  readOnly?: boolean;
}

const pad = (value: number) => String(value).padStart(2, "0");
const toDateInput = (date: Date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
const toTimeInput = (date: Date) => `${pad(date.getHours())}:${pad(date.getMinutes())}`;

export function AddTaskModal({ onClose, onSubmit, initial, onDelete, readOnly }: AddTaskModalProps) {
  const editing = Boolean(initial);
  const [title, setTitle] = useState(initial?.title ?? "");
  const [content, setContent] = useState(initial?.content ?? "");
  const [date, setDate] = useState(() => toDateInput(initial?.at ?? new Date()));
  const [time, setTime] = useState(() => (initial?.at ? toTimeInput(initial.at) : "09:00"));
  const [platforms, setPlatforms] = useState<PlatformKey[]>(initial?.platforms ?? []);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const togglePlatform = (platform: PlatformKey) =>
    setPlatforms((current) =>
      current.includes(platform) ? current.filter((item) => item !== platform) : [...current, platform],
    );

  const canSubmit = !readOnly && Boolean(title.trim() && date && time && platforms.length);

  const handleSubmit = async (draft: boolean) => {
    if (!canSubmit || submitting) return;
    const [year, month, day] = date.split("-").map(Number);
    const [hours, minutes] = time.split(":").map(Number);
    setSubmitting(true);
    setError(null);
    try {
      await onSubmit({ title: title.trim(), content: content.trim(), at: new Date(year, month - 1, day, hours, minutes), platforms, draft });
    } catch (caught) {
      setError(errorMessage(caught));
      setSubmitting(false);
    }
  };

  const heading = readOnly ? "Publication en ligne" : editing ? "Modifier le contenu" : "Planifier un contenu";

  return (
    <Modal
      onClose={onClose}
      label={heading}
      className="w-[480px] max-w-full overflow-hidden rounded-xl border border-gray-200 bg-white shadow-[0px_12px_24px_0px_rgba(15,23,42,0.07)]"
    >
      <div className="flex items-center justify-between px-4 pb-1.5 pt-4">
        <p className="text-[14px] font-semibold text-gray-900">{heading}</p>
        <button
          type="button"
          onClick={onClose}
          aria-label="Fermer"
          className="flex size-6 items-center justify-center rounded-full bg-gray-100 text-gray-500 hover:bg-gray-200"
        >
          <X className="size-3" />
        </button>
      </div>

      <div className="flex flex-col gap-4 px-4 pb-5 pt-3">
        <div className="rounded-md border border-gray-200 px-3 py-2">
          <input
            autoFocus={!readOnly}
            type="text"
            value={title}
            disabled={readOnly}
            aria-label="Titre du contenu"
            onChange={(event) => setTitle(event.target.value)}
            onKeyDown={(event) => event.key === "Enter" && handleSubmit(false)}
            placeholder="Titre du contenu"
            className="w-full bg-transparent text-[14px] text-gray-900 outline-none placeholder:text-gray-400 disabled:text-gray-600"
          />
        </div>

        <textarea
          value={content}
          disabled={readOnly}
          aria-label="Texte de la publication"
          onChange={(event) => setContent(event.target.value)}
          placeholder="Texte de la publication (le titre est utilisé s'il est vide)"
          rows={3}
          className="w-full rounded-md bg-gray-100 px-3 py-2 text-[14px] text-gray-900 outline-none placeholder:text-gray-400 disabled:text-gray-600"
        />

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="date"
            value={date}
            disabled={readOnly}
            aria-label="Date de publication"
            onChange={(event) => setDate(event.target.value)}
            className="rounded-md border border-gray-200 px-2.5 py-1.5 text-[13px] text-gray-900 outline-none"
          />
          <input
            type="time"
            value={time}
            disabled={readOnly}
            aria-label="Heure de publication"
            onChange={(event) => setTime(event.target.value)}
            className="rounded-md border border-gray-200 px-2.5 py-1.5 text-[13px] text-gray-900 outline-none"
          />
        </div>

        <div className="flex items-center gap-2">
          {PICKABLE_PLATFORMS.map((platform) => (
            <button
              key={platform}
              type="button"
              disabled={readOnly}
              onClick={() => togglePlatform(platform)}
              aria-pressed={platforms.includes(platform)}
              aria-label={PLATFORM_LABEL[platform]}
              title={PLATFORM_LABEL[platform]}
              className={`flex size-8 items-center justify-center rounded-lg border transition-colors ${
                platforms.includes(platform) ? "border-[#0084ff] bg-[#0084ff]/10" : "border-gray-200 hover:bg-gray-50"
              }`}
            >
              {PLATFORM_ICON[platform]}
            </button>
          ))}
        </div>

        {error && (
          <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-[13px] text-red-700">
            {error}
          </p>
        )}

        <div className="flex items-center justify-between gap-2">
          {onDelete ? (
            <button type="button" onClick={onDelete} className="flex items-center gap-1.5 rounded-md px-2 py-2 text-[13px] font-medium text-red-600 hover:bg-red-50">
              <Trash2 className="size-3.5" />
              Supprimer
            </button>
          ) : (
            <span />
          )}
          {!readOnly && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleSubmit(true)}
                disabled={!canSubmit || submitting}
                className="rounded-md border border-gray-200 px-3.5 py-2 text-[13px] font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-40"
              >
                Brouillon
              </button>
              <button
                type="button"
                onClick={() => handleSubmit(false)}
                disabled={!canSubmit || submitting}
                className="rounded-md bg-gray-900 px-3.5 py-2 text-[13px] font-semibold text-white hover:bg-gray-800 disabled:opacity-40"
              >
                {editing ? "Enregistrer" : "Planifier"}
              </button>
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}
