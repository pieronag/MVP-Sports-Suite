import { NextResponse } from "next/server";
import { verifyAuthedCaller } from "@/services/server/server-auth";
import { readBody, docId } from "@/services/server/http";
import { syncBooking } from "@/services/server/bookingProjections";
import { adminDb } from "@/services/server/firebase-admin";
import { worksAtTenant } from "@/services/server/tenantAccess";
import { tooManyRequests } from "@/services/server/rateLimit";

// Recalcula horarios ocupados y reseña de una reserva tras crearla, editarla o cancelarla.
// Es idempotente, pero cada llamada lee todas las reservas de esa cancha y día: solo el titular o el personal
// del recinto, y con límite. Antes cualquier sesión podía pedirlo en bucle para cualquier reserva y agotar la cuota.
export async function POST(request: Request) {
  const caller = await verifyAuthedCaller(request);
  if (!caller) return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  const limited = await tooManyRequests(`sync_${caller.uid}`, 30, 60_000);
  if (limited) return limited;
  try {
    const body = await readBody(request);
    const bookingId = docId(body.bookingId);
    if (!bookingId) return NextResponse.json({ error: "Falta la reserva" }, { status: 400 });
    const b = (await adminDb().collection("bookings").doc(bookingId).get()).data();
    const staff = b?.tenantId ? await worksAtTenant(caller.uid, b.tenantId) : false;
    // Una reserva borrada (b vacío) solo la puede sincronizar el personal, que es quien borra
    if (!staff && (!b || b.userId !== caller.uid)) return NextResponse.json({ error: "No autorizado" }, { status: 403 });
    // La posición anterior (al mover una reserva) solo la indica el personal del recinto
    const prev = staff && body?.prev && typeof body.prev === "object"
      ? { courtId: String(body.prev.courtId || ""), date: body.prev.date, startTime: String(body.prev.startTime || "") }
      : null;
    const res = await syncBooking(bookingId, prev);
    return NextResponse.json({ ok: true, ...res });
  } catch (e) {
    console.error("booking sync", e);
    return NextResponse.json({ error: "No se pudo sincronizar" }, { status: 500 });
  }
}
