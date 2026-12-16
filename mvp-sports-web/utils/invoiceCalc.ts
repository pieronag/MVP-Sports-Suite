// Liquidación mensual de un recinto. Modelo v3 (founder/offer.md): cuota fija mensual del plan y 0% de comisión
// sobre las reservas. El desglose conserva los mismos campos para no romper el historial de facturas.
import type { Booking } from "@/types/booking";
import { countsAsIncome } from "@/utils/bookingModel";
import { billableFraction, type TrialFields } from "@/utils/trial";

export interface PlanConfig { id?: string; name?: string; price?: number }

export function findPlan(plans: PlanConfig[], tenant: { planId?: string; plan?: string }) {
  const ref = String(tenant.planId || tenant.plan || "").toLowerCase();
  if (!ref) return undefined;
  return plans.find((p) => String(p.id || "").toLowerCase() === ref || String(p.name || "").toLowerCase() === ref);
}

// month (YYYY-MM): descuenta los días de prueba gratis y anula el mes cubierto por la garantía
export function invoiceFor(tenant: { id: string; planId?: string; plan?: string } & TrialFields, bookings: Booking[], plans: PlanConfig[], month?: string) {
  const plan = findPlan(plans, tenant);
  const planCost = Number(plan?.price || 0);
  const waived = !!month && tenant.guaranteeWaiverMonth === month;
  const fraction = month ? billableFraction(month, tenant) : 1;
  const amount = waived ? 0 : Math.round(planCost * fraction);
  // Ingreso real del recinto (pagadas vigentes e inasistencias): informativo, no se cobra
  const mine = bookings.filter((b) => b.tenantId === tenant.id && countsAsIncome(b));
  const totalRevenue = mine.reduce((acc, b) => acc + b.price, 0);
  return {
    amount,
    breakdown: { planName: plan?.name || "Base", planCost, commissionRate: 0, commissionTotal: 0, totalBookings: mine.length, totalRevenue,
      ...(fraction < 1 ? { trialDiscount: planCost - Math.round(planCost * fraction) } : {}), ...(waived ? { guaranteeWaived: true } : {}) },
  };
}
