import { Component } from "react";
import type { ErrorInfo, ReactNode } from "react";
import { ServerCrash } from "lucide-react";
import { SystemMessage } from "@/features/system/pages/SystemMessage";

interface State {
  failed: boolean;
}

/** Page 500 : une erreur de rendu ne laisse jamais un écran blanc. */
export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { failed: false };

  static getDerivedStateFromError(): State {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("Erreur d'affichage", error, info.componentStack);
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <SystemMessage
        icon={ServerCrash}
        code="500"
        title="Une erreur est survenue"
        message="Cette page n'a pas pu s'afficher. Rechargez-la ; si le problème persiste, contactez le support."
        action={
          <button type="button" onClick={() => window.location.reload()} className="rounded-md bg-gray-900 px-3.5 py-2 text-[13px] font-semibold text-white hover:bg-gray-800">
            Recharger la page
          </button>
        }
      />
    );
  }
}
