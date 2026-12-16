// Canchas que incluye cada plan (components/landing/plans.ts, PLAN_CAPACITY): Básico hasta 4, Pro hasta 8, Club sin tope
const MAX_COURTS: Record<string, number> = { basic: 4, pro: 8 };

export function maxCourtsFor(planId?: string | null): number {
  return MAX_COURTS[String(planId || "").toLowerCase()] ?? Infinity;
}

export function courtLimitError(planId: string | null | undefined, currentCourts: number): string | null {
  const max = maxCourtsFor(planId);
  if (currentCourts < max) return null;
  const next = max <= 4 ? "Pro (hasta 8 canchas)" : "Club (9 canchas o más)";
  return `Tu plan incluye hasta ${max} canchas. Para agregar más, cambia al plan ${next} en Pagos y Planes.`;
}
