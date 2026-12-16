import { describe, it, expect } from "vitest";
import { billableFraction, guaranteeStatus, trialDaysLeft, trialEndFrom, nextMonthKey } from "../utils/trial";
import { invoiceFor } from "../utils/invoiceCalc";

const plans = [{ id: "pro", name: "Pro", price: 34990 }];
const created = new Date("2026-03-20T12:00:00Z");
const trialEndsAt = trialEndFrom(created); // 2026-04-03

describe("prueba gratis de 14 días", () => {
  it("dura 14 días desde la creación", () => {
    expect(trialEndsAt.toISOString()).toBe("2026-04-03T12:00:00.000Z");
    expect(trialDaysLeft({ trialEndsAt }, new Date("2026-03-30T12:00:00Z"))).toBe(4);
    expect(trialDaysLeft({ trialEndsAt }, new Date("2026-04-05T00:00:00Z"))).toBe(0);
  });
  it("el mes completamente cubierto por la prueba no se cobra", () => {
    expect(invoiceFor({ id: "t", planId: "pro", trialEndsAt: new Date("2026-05-02T00:00:00Z") }, [], plans, "2026-04").amount).toBe(0);
  });
  it("el mes en que termina la prueba se cobra solo por los días pagados", () => {
    const f = billableFraction("2026-04", { trialEndsAt });
    expect(f).toBeCloseTo(27.5 / 30, 5); // termina el 3 de abril a mediodía
    const r = invoiceFor({ id: "t", planId: "pro", trialEndsAt }, [], plans, "2026-04");
    expect(r.amount).toBe(Math.round(34990 * f));
    expect(r.breakdown.trialDiscount).toBe(34990 - r.amount);
  });
  it("después de la prueba se cobra la cuota completa; sin prueba también", () => {
    expect(invoiceFor({ id: "t", planId: "pro", trialEndsAt }, [], plans, "2026-05").amount).toBe(34990);
    expect(invoiceFor({ id: "t", planId: "pro" }, [], plans, "2026-05").amount).toBe(34990);
  });
});

describe("garantía de 60 días", () => {
  it("no se puede pedir durante la prueba", () => {
    expect(guaranteeStatus({ trialEndsAt }, new Date("2026-04-01T00:00:00Z")).ok).toBe(false);
  });
  it("se puede pedir dentro de los 60 días siguientes a la prueba", () => {
    expect(guaranteeStatus({ trialEndsAt }, new Date("2026-05-20T00:00:00Z")).ok).toBe(true);
  });
  it("vence a los 60 días y se usa una sola vez", () => {
    expect(guaranteeStatus({ trialEndsAt }, new Date("2026-06-03T13:00:00Z")).ok).toBe(false);
    expect(guaranteeStatus({ trialEndsAt, guaranteeClaimedAt: new Date() }, new Date("2026-05-20T00:00:00Z")).ok).toBe(false);
  });
  it("recintos antiguos sin prueba no tienen garantía", () => {
    expect(guaranteeStatus({}, new Date()).ok).toBe(false);
  });
  it("el mes cubierto por la garantía no se cobra; los otros sí", () => {
    const t = { id: "t", planId: "pro", trialEndsAt, guaranteeWaiverMonth: "2026-06" };
    const r = invoiceFor(t, [], plans, "2026-06");
    expect(r.amount).toBe(0);
    expect(r.breakdown.guaranteeWaived).toBe(true);
    expect(invoiceFor(t, [], plans, "2026-07").amount).toBe(34990);
  });
  it("el mes de la garantía es el siguiente al de la solicitud (hora de Chile)", () => {
    expect(nextMonthKey(new Date("2026-05-20T12:00:00Z"))).toBe("2026-06");
    expect(nextMonthKey(new Date("2026-12-31T12:00:00Z"))).toBe("2027-01");
    expect(nextMonthKey(new Date("2026-06-01T02:00:00Z"))).toBe("2026-06"); // 31 de mayo en Chile
  });
});
