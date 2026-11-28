import { useState } from "react";
import { Activity, Bell, Calendar, Clock, Lock, Paperclip, Send, X } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { PlatformPicker } from "@/features/planificateur/components/PlatformPicker";
import { dateToInputValue, hourIndexToTimeInputValue, timeInputValueToHourIndex } from "@/features/planificateur/constants";
import type { CalendarDay, EventKind } from "@/features/planificateur/types";
import type { PlatformKey } from "@/features/dashboard/types";
import { errorMessage } from "@/lib/axios";

const TABS: { key: EventKind; label: string }[] = [
  { key: "event", label: "Évènement" },
  { key: "media", label: "Media" },
  { key: "absence", label: "Absence" },
];

const TITLE_PLACEHOLDER: Record<EventKind, string> = {
  event: "Ajouter un titre, @ pour les personnes, @@ pour les tâches...",
  media: "Titre du média à publier...",
  absence: "Raison de l'absence...",
};

export interface EventPopupSubmitInput {
  kind: EventKind;
  title: string;
  content: string;
  platforms: PlatformKey[];
  date: string;
  hourIndex: number;
  allDay: boolean;
  files: File[];
}

interface EventPopupProps {
  days: CalendarDay[];
  initialDayIndex: number;
  initialHourIndex: number;
  onClose: () => void;
  onSubmit: (input: EventPopupSubmitInput) => Promise<void>;
}

export function EventPopup({ days, initialDayIndex, initialHourIndex, onClose, onSubmit }: EventPopupProps) {
  const [activeTab, setActiveTab] = useState<EventKind>("event");
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [platforms, setPlatforms] = useState<PlatformKey[]>([]);
  const [date, setDate] = useState(() => dateToInputValue(days[initialDayIndex].date));
  const [hourIndex, setHourIndex] = useState(initialHourIndex);
  const [allDay, setAllDay] = useState(false);
  const [mediaFiles, setMediaFiles] = useState<File[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const togglePlatform = (platform: PlatformKey) => {
    setPlatforms((current) =>
      current.includes(platform) ? current.filter((item) => item !== platform) : [...current, platform],
    );
  };

  // Une publication a besoin d'au moins un réseau ; une absence, non.
  const needsPlatform = activeTab !== "absence" && platforms.length === 0;
  const canSubmit = Boolean(title.trim()) && !needsPlatform && !submitting;

  const handleSubmit = async () => {
    if (!canSubmit) return;
    setSubmitting(true);
    setError(null);
    try {
      await onSubmit({ kind: activeTab, title: title.trim(), content: content.trim(), platforms, date, hourIndex, allDay, files: mediaFiles });
    } catch (caught) {
      setError(errorMessage(caught));
      setSubmitting(false);
    }
  };

  return (
    <Modal
      onClose={onClose}
      className="w-[480px] max-w-full overflow-hidden rounded-xl border border-gray-200 bg-white shadow-[0px_12px_24px_0px_rgba(15,23,42,0.07)]"
    >
      <div className="flex items-center justify-between px-3 pb-1.5 pt-3">
        <div className="flex items-center gap-1">
          {TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`rounded-md px-2.5 py-1.5 text-[13px] transition-colors ${
                activeTab === tab.key ? "bg-gray-800 font-semibold text-white" : "font-medium text-[#6b6b6b] hover:bg-gray-100"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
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
            autoFocus
            type="text"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            onKeyDown={(event) => event.key === "Enter" && handleSubmit()}
            placeholder={TITLE_PLACEHOLDER[activeTab]}
            className="w-full bg-transparent text-[14px] text-gray-900 outline-none placeholder:text-gray-400"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="date"
            value={date}
            onChange={(event) => event.target.value && setDate(event.target.value)}
            className="font-heading rounded border border-transparent bg-transparent px-1 py-0.5 text-[14px] text-[#1a1a1a] hover:border-gray-200"
          />
          <span className="text-[14px] text-[#6b6b6b]">→</span>
          <Clock className="size-[13px] shrink-0 text-gray-500" />
          <input
            type="time"
            value={hourIndexToTimeInputValue(hourIndex)}
            onChange={(event) => setHourIndex(timeInputValueToHourIndex(event.target.value))}
            className="font-heading rounded border border-transparent bg-transparent px-1 py-0.5 text-[14px] text-[#1a1a1a] hover:border-gray-200"
          />
        </div>

        {activeTab === "event" && (
          <>
            <PlatformPicker selected={platforms} onToggle={togglePlatform} />

            <div className="flex flex-wrap items-center gap-1 text-[12px] whitespace-nowrap">
              <span className="text-[#6b6b6b]">Toute la journée</span>
              <span className="text-gray-400">·</span>
              <span className="text-[#6b6b6b]">Fuseau horaire</span>
              <span className="text-gray-400">·</span>
              <span className="text-[#6b6b6b]">Répéter</span>
            </div>

            <p className="text-[13px] text-[#6b6b6b]">Ajouter un contenu</p>

            <div className="flex w-full items-center gap-4 rounded-md bg-gray-100 px-4 py-2.5">
              <input
                type="text"
                value={content}
                onChange={(event) => setContent(event.target.value)}
                onKeyDown={(event) => event.key === "Enter" && handleSubmit()}
                placeholder="@ pour les personnes, @@ pour les tâches..."
                className="flex-1 bg-transparent text-[14px] text-gray-900 outline-none placeholder:text-gray-400"
              />
              <button
                type="button"
                onClick={handleSubmit}
                disabled={!canSubmit}
                aria-label="Créer l'événement"
                className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#01af3e] text-white transition-opacity hover:opacity-90 disabled:opacity-40"
              >
                <Send className="size-4" />
              </button>
            </div>
          </>
        )}

        {activeTab === "media" && (
          <>
            <PlatformPicker selected={platforms} onToggle={togglePlatform} />
            <label className="flex w-full cursor-pointer flex-col items-center gap-2 rounded-md border border-dashed border-gray-300 bg-gray-50 px-4 py-6 text-center hover:bg-gray-100">
              <Paperclip className="size-5 text-gray-400" />
              <span className="text-[13px] text-gray-500">Glissez-déposez des fichiers ou cliquez pour parcourir</span>
              <input
                type="file"
                multiple
                accept="image/*,video/*"
                aria-label="Fichier à publier"
                className="hidden"
                onChange={(event) => setMediaFiles(Array.from(event.target.files ?? []))}
              />
            </label>
            {mediaFiles.length > 0 && (
              <ul className="flex flex-wrap gap-2">
                {mediaFiles.map((file) => (
                  <li key={file.name} className="rounded-full bg-gray-100 px-3 py-1 text-[12px] text-gray-700">
                    {file.name}
                  </li>
                ))}
              </ul>
            )}
            <button
              type="button"
              onClick={handleSubmit}
              disabled={!canSubmit}
              className="flex w-full items-center justify-center rounded-md bg-[#01af3e] py-2.5 text-[13px] font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-40"
            >
              Planifier le média
            </button>
          </>
        )}

        {activeTab === "absence" && (
          <>
            <div className="flex items-center gap-2">
              <input
                id="all-day"
                type="checkbox"
                checked={allDay}
                onChange={(event) => setAllDay(event.target.checked)}
                className="size-4 rounded border-gray-300 text-[#01af3e] focus:ring-[#01af3e]"
              />
              <label htmlFor="all-day" className="text-[13px] text-gray-700">
                Toute la journée
              </label>
            </div>
            <textarea
              value={content}
              onChange={(event) => setContent(event.target.value)}
              placeholder="Précisions sur l'absence (optionnel)..."
              rows={2}
              className="w-full rounded-md bg-gray-100 px-4 py-2.5 text-[14px] text-gray-900 outline-none placeholder:text-gray-400"
            />
            <button
              type="button"
              onClick={handleSubmit}
              disabled={!canSubmit}
              className="flex w-full items-center justify-center rounded-md bg-[#01af3e] py-2.5 text-[13px] font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-40"
            >
              Marquer comme absent
            </button>
          </>
        )}
      </div>

      {(error || (needsPlatform && title.trim())) && (
        <p role={error ? "alert" : undefined} className={`mx-4 mb-4 rounded-md px-3 py-2 text-[13px] ${error ? "bg-red-50 text-red-700" : "bg-gray-50 text-gray-500"}`}>
          {error ?? "Choisissez au moins un réseau social."}
        </p>
      )}

      <div className="h-px w-full bg-gray-200" />

      <div className="flex items-center justify-between px-4 py-3">
        <div className="flex items-center gap-3 text-[12px] text-[#6b6b6b]">
          <span className="flex items-center gap-1.5">
            <Lock className="size-3.5" />
            Par défaut
          </span>
          <span className="flex items-center gap-1.5">
            <Activity className="size-3.5" />
            Occupé
          </span>
          <Calendar className="size-4 text-blue-500" />
        </div>
        <div className="flex items-center gap-3">
          <Bell className="size-4 text-gray-500" />
          <span className="flex size-5 items-center justify-center rounded-full bg-gray-800 text-[10px] font-semibold text-white">
            U
          </span>
        </div>
      </div>
    </Modal>
  );
}
