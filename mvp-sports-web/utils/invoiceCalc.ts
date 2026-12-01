// Liquidación mensual de un recinto. Modelo v3 (founder/offer.md): cuota fija mensual del plan y 0% de comisión
// sobre las reservas. El desglose conserva los mismos campos para no romper el historial de facturas.
import type { Booking } from "@/types/booking";
import { countsAsIncome } from "@/utils/bookingModel";

export interface PlanConfig { id?: string; name?: string; price?: number }

export function findPlan(plans: PlanConfig[], tenant: { planId?: string; plan?: string }) {
  const ref = String(tenant.planId || tenant.plan || "").toLowerCase();
  if (!ref) return undefined;
  return plans.find((p) => String(p.id || "").toLowerCase() === ref || String(p.name || "").toLowerCase() === ref);
}

export function invoiceFor(tenant: { id: string; planId?: string; plan?: string }, bookings: Booking[], plans: PlanConfig[]) {
  const plan = findPlan(plans, tenant);
  const planCost = Number(plan?.price || 0);
  // Ingreso real del recinto (pagadas vigentes e inasistencias): informativo, no se cobra
  const mine = bookings.filter((b) => b.tenantId === tenant.id && countsAsIncome(b));
  const totalRevenue = mine.reduce((acc, b) => acc + b.price, 0);
  return {
    amount: planCost,
    breakdown: { planName: plan?.name || "Base", planCost, commissionRate: 0, commissionTotal: 0, totalBookings: mine.length, totalRevenue },
  };
}
