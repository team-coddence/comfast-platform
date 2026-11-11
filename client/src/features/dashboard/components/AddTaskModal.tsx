import { useState } from "react";
import { X } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { PLATFORM_ICON } from "@/features/dashboard/components/platformIconMap";
import type { PlatformKey } from "@/features/dashboard/types";

const PLATFORMS: PlatformKey[] = ["x", "instagram", "gallery", "linkedin"];

interface AddTaskModalProps {
  onClose: () => void;
  onSubmit: (input: { title: string; at: Date; platforms: PlatformKey[] }) => void;
}

const pad = (value: number) => String(value).padStart(2, "0");
const toDateInput = (date: Date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

export function AddTaskModal({ onClose, onSubmit }: AddTaskModalProps) {
  const [title, setTitle] = useState("");
  const [date, setDate] = useState(() => toDateInput(new Date()));
  const [time, setTime] = useState("09:00");
  const [platforms, setPlatforms] = useState<PlatformKey[]>([]);

  const togglePlatform = (platform: PlatformKey) =>
    setPlatforms((current) =>
      current.includes(platform) ? current.filter((item) => item !== platform) : [...current, platform],
    );

  const handleSubmit = () => {
    if (!title.trim() || !date || !time) return;
    const [year, month, day] = date.split("-").map(Number);
    const [hours, minutes] = time.split(":").map(Number);
    onSubmit({ title: title.trim(), at: new Date(year, month - 1, day, hours, minutes), platforms });
  };

  return (
    <Modal
      onClose={onClose}
      className="w-[480px] max-w-[95vw] overflow-hidden rounded-xl border border-gray-200 bg-white shadow-[0px_12px_24px_0px_rgba(15,23,42,0.07)]"
    >
      <div className="flex items-center justify-between px-4 pb-1.5 pt-4">
        <p className="text-[14px] font-semibold text-gray-900">Planifier un contenu</p>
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
            placeholder="Titre du contenu"
            className="w-full bg-transparent text-[14px] text-gray-900 outline-none placeholder:text-gray-400"
          />
        </div>

        <div className="flex items-center gap-2">
          <input
            type="date"
            value={date}
            onChange={(event) => setDate(event.target.value)}
            className="rounded-md border border-gray-200 px-2.5 py-1.5 text-[13px] text-gray-900 outline-none"
          />
          <input
            type="time"
            value={time}
            onChange={(event) => setTime(event.target.value)}
            className="rounded-md border border-gray-200 px-2.5 py-1.5 text-[13px] text-gray-900 outline-none"
          />
        </div>

        <div className="flex items-center gap-2">
          {PLATFORMS.map((platform) => (
            <button
              key={platform}
              type="button"
              onClick={() => togglePlatform(platform)}
              aria-pressed={platforms.includes(platform)}
              className={`flex size-8 items-center justify-center rounded-lg border transition-colors ${
                platforms.includes(platform) ? "border-[#0084ff] bg-[#0084ff]/10" : "border-gray-200 hover:bg-gray-50"
              }`}
            >
              {PLATFORM_ICON[platform]}
            </button>
          ))}
        </div>

        <div className="flex justify-end">
          <button
            type="button"
            onClick={handleSubmit}
            disabled={!title.trim() || !date || !time}
            className="rounded-md bg-gray-900 px-3.5 py-2 text-[13px] font-semibold text-white hover:bg-gray-800 disabled:opacity-40"
          >
            Planifier
          </button>
        </div>
      </div>
    </Modal>
  );
}
