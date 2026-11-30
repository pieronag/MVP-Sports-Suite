import { describe, it, expect } from "vitest";
import { invoiceStatus, isInvoicePaid, toggledInvoiceStatus } from "../utils/invoiceStatus";

describe("estado de liquidación", () => {
  it("lee igual los estados nuevos y los antiguos", () => {
    expect(["Pagada", "pagada", "paid", " PAID "].map(invoiceStatus)).toEqual(["paid", "paid", "paid", "paid"]);
    expect(["Pendiente", "pending"].map(invoiceStatus)).toEqual(["pending", "pending"]);
    expect(["Vencida", "overdue"].map(invoiceStatus)).toEqual(["overdue", "overdue"]);
    expect(invoiceStatus("Anulada")).toBe("other");
    expect(invoiceStatus(undefined)).toBe("other");
  });

  it("una factura antigua 'paid' se puede volver a pendiente (antes quedaba trabada en Pagada)", () => {
    expect(toggledInvoiceStatus("paid")).toBe("Pendiente");
    expect(toggledInvoiceStatus("Pagada")).toBe("Pendiente");
    expect(toggledInvoiceStatus("Vencida")).toBe("Pagada");
    expect(isInvoicePaid("overdue")).toBe(false);
  });
});
