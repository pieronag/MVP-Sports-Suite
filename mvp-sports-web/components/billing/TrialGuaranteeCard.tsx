"use client";
import { useState } from "react";
import { postApi } from "@/services/client/apiClient";
import { trialDaysLeft, guaranteeStatus, toDateOrNull, type TrialFields } from "@/utils/trial";

type Props = { tenantId: string; tenant: TrialFields; onClaimed: (waiverMonth: string) => void; notify: (msg: string, kind: "success" | "error") => void };

const fmt = (d: Date) => d.toLocaleDateString("es-CL", { day: "numeric", month: "long", year: "numeric" });
const monthName = (key: string) => {
  const [y, m] = key.split("-").map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString("es-CL", { month: "long", year: "numeric" });
};

// Estado de la prueba gratis y botón para pedir la garantía de 60 días
export default function TrialGuaranteeCard({ tenantId, tenant, onClaimed, notify }: Props) {
  const [isConfirming, setIsConfirming] = useState(false);
  const [reason, setReason] = useState("");
  const [isSending, setIsSending] = useState(false);
  const trialEnd = toDateOrNull(tenant.trialEndsAt);
  if (!trialEnd) return null;

  const daysLeft = trialDaysLeft(tenant);
  const status = guaranteeStatus(tenant);

  const claim = async () => {
    setIsSending(true);
    try {
      const r = await postApi<{ waiverMonth: string }>("/api/billing/plan", { action: "guarantee", tenantId, reason });
      onClaimed(r.waiverMonth);
      notify(`Garantía aplicada: no pagas la cuota de ${monthName(r.waiverMonth)}.`, "success");
      setIsConfirming(false);
    } catch (e) {
      notify(e instanceof Error ? e.message : "No se pudo aplicar la garantía.", "error");
    } finally { setIsSending(false); }
  };

  const box = "rounded-md border p-5 space-y-3 bg-white dark:bg-slate-900/50 border-slate-200 dark:border-white/10";
  const label = "text-[11px] font-black uppercase tracking-[0.15em] text-emerald-600 dark:text-[#00df82]";

  if (daysLeft > 0) return (
    <section className={box} aria-label="Prueba gratis">
      <p className={label}>Prueba gratis</p>
      <p className="text-sm font-bold text-slate-900 dark:text-white">Te quedan {daysLeft} {daysLeft === 1 ? "día" : "días"} gratis. La cuota empieza a correr el {fmt(trialEnd)}.</p>
      <p className="text-xs text-slate-500">Esos días no se cobran: la primera factura descuenta la parte del mes que cubrió la prueba.</p>
    </section>
  );

  if (tenant.guaranteeWaiverMonth) return (
    <section className={box} aria-label="Garantía">
      <p className={label}>Garantía usada</p>
      <p className="text-sm font-bold text-slate-900 dark:text-white">No pagas la cuota de {monthName(tenant.guaranteeWaiverMonth)}.</p>
    </section>
  );

  if (!status.ok) return null;

  return (
    <section className={box} aria-label="Garantía">
      <p className={label}>Garantía de 60 días</p>
      <p className="text-sm font-bold text-slate-900 dark:text-white">Si MVP Sports no te ahorró tiempo ni subió tu ocupación, no pagas el mes siguiente.</p>
      <p className="text-xs text-slate-500">Puedes pedirla una vez, hasta el {fmt(status.deadline)}.</p>
      {!isConfirming ? (
        <button type="button" onClick={() => setIsConfirming(true)} className="px-5 py-2.5 rounded-md border border-slate-200 dark:border-white/10 text-xs font-black uppercase tracking-widest text-slate-700 dark:text-white hover:border-emerald-500/40">
          Pedir la garantía
        </button>
      ) : (
        <div className="space-y-3">
          <label className="block text-xs font-bold text-slate-600 dark:text-slate-300" htmlFor="guarantee-reason">¿Qué no funcionó? (opcional, nos ayuda a mejorar)</label>
          <textarea id="guarantee-reason" value={reason} onChange={(e) => setReason(e.target.value)} maxLength={500} rows={3} className="w-full rounded-md border border-slate-200 dark:border-white/10 bg-white dark:bg-[#020611] p-3 text-sm" />
          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={isSending} onClick={claim} className="px-5 py-2.5 rounded-md bg-emerald-500 text-white text-xs font-black uppercase tracking-widest disabled:opacity-50">
              {isSending ? "Aplicando…" : "Confirmar: no pagar el mes siguiente"}
            </button>
            <button type="button" disabled={isSending} onClick={() => setIsConfirming(false)} className="px-5 py-2.5 rounded-md text-xs font-black uppercase tracking-widest text-slate-500">Cancelar</button>
          </div>
        </div>
      )}
    </section>
  );
}
