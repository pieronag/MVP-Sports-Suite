import { describe, it, expect } from "vitest";
import { invoiceFor } from "../utils/invoiceCalc";
import { normalizeBooking } from "../utils/bookingModel";

const b = (id: string, d: Record<string, unknown>) => normalizeBooking(id, { tenantId: "t1", ...d });
const plans = [{ id: "pro", name: "Pro", price: 34990, commission: 5 }];

describe("invoiceFor (modelo v3: cuota fija, sin comisión)", () => {
  const bookings = [
    b("1", { paymentStatus: "paid", totalPrice: 20000 }),
    b("2", { paymentStatus: "paid", totalPrice: 20000, checkIn: true, status: "active" }),
    b("3", { paymentStatus: "paid", totalPrice: 20000, status: "no-show" }),
    b("4", { paymentStatus: "paid", totalPrice: 20000, status: "cancelled" }), // anulada: no cuenta
    b("5", { paymentStatus: "refunded", totalPrice: 20000, status: "cancelled" }), // reembolsada: no cuenta
    b("6", { paymentStatus: "pending", totalPrice: 20000 }), // sin pagar: no cuenta
    normalizeBooking("7", { tenantId: "otro", paymentStatus: "paid", totalPrice: 99000 }),
  ];

  it("cobra solo la cuota del plan, aunque el plan tuviera comisión configurada", () => {
    const r = invoiceFor({ id: "t1", planId: "PRO" }, bookings, plans);
    expect(r.amount).toBe(34990);
    expect(r.breakdown).toEqual({ planName: "Pro", planCost: 34990, commissionRate: 0, commissionTotal: 0, totalBookings: 3, totalRevenue: 60000 });
  });

  it("sin plan reconocido no cobra comisión por defecto: cuesta 0", () => {
    const r = invoiceFor({ id: "t1", plan: "desconocido" }, bookings, plans);
    expect(r.amount).toBe(0);
    expect(r.breakdown.commissionTotal).toBe(0);
  });
});
