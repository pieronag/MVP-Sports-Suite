"use client";

import { AlertCircle } from "@/components/player/icons";

type Props = { message: string; onRetry?: () => void; isDark?: boolean };

/** Aviso de carga fallida con reintento. Evita mostrar "no tienes datos" cuando en realidad no se pudo leer. */
export function LoadError({ message, onRetry, isDark = false }: Props) {
  return (
    <div role="alert" className={`mx-5 my-4 rounded-md p-4 flex items-start gap-3 ${isDark ? "bg-rose-500/10 text-rose-300" : "bg-rose-50 text-rose-700"}`}>
      <AlertCircle size={18} className="shrink-0 mt-0.5" />
      <div className="flex-1 min-w-0">
        <p className="text-[13px] font-semibold">{message}</p>
        {onRetry && (
          <button type="button" onClick={onRetry} className="mt-2 text-[13px] font-bold underline underline-offset-2">
            Reintentar
          </button>
        )}
      </div>
    </div>
  );
}
