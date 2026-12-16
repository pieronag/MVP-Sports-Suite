// Prueba gratis y garantía (founder/offer.md v3):
// - Prueba: los primeros 14 días desde la creación del recinto no se cobra cuota.
// - Garantía: durante los 60 días siguientes al fin de la prueba el dueño puede pedirla una vez;
//   el mes siguiente a la solicitud no se cobra (costo máximo acotado: una sola vez por recinto).
export const TRIAL_DAYS = 14;
export const GUARANTEE_DAYS = 60;
const DAY_MS = 86_400_000;

type DateLike = Date | { toDate: () => Date } | string | number | null | undefined;

export interface TrialFields {
  trialEndsAt?: DateLike;
  guaranteeClaimedAt?: DateLike;
  guaranteeWaiverMonth?: string | null;
}

export function toDateOrNull(d: DateLike): Date | null {
  if (!d) return null;
  if (d instanceof Date) return isNaN(d.getTime()) ? null : d;
  if (typeof d === "object" && typeof d.toDate === "function") return d.toDate();
  const parsed = new Date(d as string | number);
  return isNaN(parsed.getTime()) ? null : parsed;
}

export function trialEndFrom(start: Date): Date {
  return new Date(start.getTime() + TRIAL_DAYS * DAY_MS);
}

export function trialDaysLeft(t: TrialFields, now = new Date()): number {
  const end = toDateOrNull(t.trialEndsAt);
  if (!end || end <= now) return 0;
  return Math.ceil((end.getTime() - now.getTime()) / DAY_MS);
}

export function guaranteeDeadline(t: TrialFields): Date | null {
  const end = toDateOrNull(t.trialEndsAt);
  return end ? new Date(end.getTime() + GUARANTEE_DAYS * DAY_MS) : null;
}

export type GuaranteeStatus = { ok: true; deadline: Date } | { ok: false; reason: string };

export function guaranteeStatus(t: TrialFields, now = new Date()): GuaranteeStatus {
  if (t.guaranteeClaimedAt) return { ok: false, reason: "La garantía ya se usó en este recinto." };
  const end = toDateOrNull(t.trialEndsAt);
  const deadline = guaranteeDeadline(t);
  if (!end || !deadline) return { ok: false, reason: "Este recinto no tiene garantía activa." };
  if (now < end) return { ok: false, reason: "La garantía se puede pedir cuando termine la prueba gratis." };
  if (now > deadline) return { ok: false, reason: "Pasaron los 60 días de la garantía." };
  return { ok: true, deadline };
}

// Mes siguiente al de la fecha dada, en formato YYYY-MM (hora de Chile)
export function nextMonthKey(now = new Date()): string {
  const [y, m] = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Santiago", year: "numeric", month: "2-digit" })
    .format(now).split("-").map(Number);
  return m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, "0")}`;
}

// Fracción del mes (YYYY-MM) que se cobra: excluye los días que cubre la prueba gratis
export function billableFraction(month: string, t: TrialFields): number {
  const end = toDateOrNull(t.trialEndsAt);
  if (!end) return 1;
  const [y, m] = month.split("-").map(Number);
  const start = Date.UTC(y, m - 1, 1), next = Date.UTC(y, m, 1);
  const days = (next - start) / DAY_MS;
  if (end.getTime() <= start) return 1;
  if (end.getTime() >= next) return 0;
  return (next - end.getTime()) / DAY_MS / days;
}
