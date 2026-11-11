import { useEffect, useState } from "react";

/**
 * Renvoie `true` pendant `delayMs`, puis `false`.
 *
 * TODO: remplacer par le vrai flag `isLoading` d'un appel API une fois les
 * endpoints branchés (voir les fichiers `*.api.ts` de chaque feature) — ce
 * hook ne fait que simuler un temps de chargement pour afficher le squelette.
 */
export function useSimulatedLoading(delayMs = 600): boolean {
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const timeout = setTimeout(() => setLoading(false), delayMs);
    return () => clearTimeout(timeout);
  }, [delayMs]);

  return loading;
}
