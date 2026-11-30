// Estado de una liquidación. Hay facturas antiguas con "paid", "pagada", "overdue"... y las nuevas con
// "Pagada" / "Pendiente" / "Vencida": todas las pantallas deben leerlas igual.
export type InvoiceStatus = "paid" | "pending" | "overdue" | "other";

const PAID = ["pagada", "paid"];
const PENDING = ["pendiente", "pending"];
const OVERDUE = ["vencida", "overdue"];

export function invoiceStatus(raw: unknown): InvoiceStatus {
  const v = String(raw || "").trim().toLowerCase();
  if (PAID.includes(v)) return "paid";
  if (OVERDUE.includes(v)) return "overdue";
  if (PENDING.includes(v)) return "pending";
  return "other";
}

export const isInvoicePaid = (raw: unknown) => invoiceStatus(raw) === "paid";

/** Estado al marcar/desmarcar como pagada (siempre se guarda con la forma nueva). */
export const toggledInvoiceStatus = (raw: unknown) => (isInvoicePaid(raw) ? "Pendiente" : "Pagada");
