import { useEffect, useRef } from "react";
import type { ReactNode } from "react";

interface ModalProps {
  onClose: () => void;
  children: ReactNode;
  className?: string;
  /** Nom accessible de la boîte de dialogue, lu par les lecteurs d'écran. */
  label?: string;
}

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Overlay plein écran + carte centrée. Se ferme sur Échap ou clic en dehors.
 * L'overlay défile quand la carte est plus haute que l'écran (mobile), et le padding
 * garde la carte à distance des bords : les cartes utilisent donc `max-w-full`.
 * Le focus reste dans la carte (Tab / Maj+Tab) et revient à l'élément d'origine à la fermeture.
 */
export function Modal({ onClose, children, className = "", label }: ModalProps) {
  const cardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const card = cardRef.current;
    // Respecte un autoFocus déjà posé par le contenu ; sinon, la carte elle-même.
    if (card && !card.contains(document.activeElement)) card.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
        return;
      }
      if (event.key !== "Tab" || !card) return;
      const focusable = Array.from(card.querySelectorAll<HTMLElement>(FOCUSABLE));
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      previouslyFocused?.focus?.();
    };
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/20" onClick={onClose}>
      <div className="flex min-h-full items-center justify-center p-3 sm:p-4">
        {/* max-w-full systématique : sans lui, une carte passée en enfant (ex. le calendrier du
            header, w-[1224px]) élargit ce wrapper et déborde de l'écran. */}
        <div
          ref={cardRef}
          role="dialog"
          aria-modal="true"
          aria-label={label}
          tabIndex={-1}
          onClick={(event) => event.stopPropagation()}
          className={`max-w-full outline-none ${className}`}
        >
          {children}
        </div>
      </div>
    </div>
  );
}
