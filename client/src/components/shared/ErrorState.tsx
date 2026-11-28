import { AlertCircle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { errorMessage } from "@/lib/axios";

interface ErrorStateProps {
  error: unknown;
  onRetry?: () => void;
  title?: string;
}

export function ErrorState({ error, onRetry, title = "Impossible de charger ces données" }: ErrorStateProps) {
  return (
    <div role="alert" className="flex flex-col items-center gap-3 rounded-md border border-red-100 bg-white px-6 py-10 text-center">
      <span className="flex size-10 items-center justify-center rounded-full bg-red-50">
        <AlertCircle className="size-5 text-red-500" />
      </span>
      <div className="flex flex-col gap-1">
        <p className="text-[14px] font-semibold text-gray-900">{title}</p>
        <p className="max-w-sm text-[13px] text-gray-500">{errorMessage(error)}</p>
      </div>
      {onRetry && (
        <Button variant="secondary" onClick={onRetry}>
          <RefreshCw className="size-3.5" />
          Réessayer
        </Button>
      )}
    </div>
  );
}
