import { useQuery } from "@tanstack/react-query";
import { getProviders, googleLoginUrl } from "@/features/auth/auth.api";

const googleIconPath =
  "M21.35 11.1H12v2.98h5.35c-.23 1.4-1.66 4.1-5.35 4.1-3.22 0-5.85-2.67-5.85-5.96S8.78 6.26 12 6.26c1.83 0 3.06.78 3.76 1.45l2.56-2.47C16.68 3.71 14.53 2.8 12 2.8 6.92 2.8 2.8 6.92 2.8 12s4.12 9.2 9.2 9.2c5.31 0 8.83-3.73 8.83-8.99 0-.6-.07-1.06-.15-1.51Z";

/** Affiché seulement si le serveur a Google OAuth configuré. */
export function GoogleButton() {
  const { data } = useQuery({ queryKey: ["auth-providers"], queryFn: getProviders, staleTime: Infinity });
  if (!data?.google) return null;
  return (
    <>
      <a
        href={googleLoginUrl()}
        className="flex w-full items-center justify-center gap-2 rounded-md border border-gray-200 bg-white py-2 text-[13px] font-semibold text-gray-900 hover:bg-gray-50"
      >
        <svg viewBox="0 0 24 24" className="size-4" aria-hidden="true">
          <path fill="currentColor" d={googleIconPath} />
        </svg>
        Continuer avec Google
      </a>
      <div className="my-5 flex items-center gap-3 text-[11px] text-gray-400">
        <span className="h-px flex-1 bg-gray-200" />
        ou
        <span className="h-px flex-1 bg-gray-200" />
      </div>
    </>
  );
}
