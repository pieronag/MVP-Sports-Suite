import { NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { notifyUser } from "@/services/server/push";
import { adminDb } from "@/services/server/firebase-admin";
import { verifyAuthedCaller } from "@/services/server/server-auth";
import { syncBooking } from "@/services/server/bookingProjections";
import { canCheckIn, canMarkNoShow } from "@/utils/bookingPolicy";
import { worksAtTenant } from "@/services/server/tenantAccess";
import { readBody, docId } from "@/services/server/http";
import { recomputePlayer } from "@/services/server/gamification";
import { tooManyRequests } from "@/services/server/rateLimit";

// Ingreso e inasistencia los registra el servidor: valida recinto, pago y horario, y recalcula la experiencia.
//   action "checkin": reserva pagada, desde 2 h antes hasta 15 min después del inicio.
//   action "noshow":  reserva sin ingreso que ya comenzó; suma un strike al jugador.
export async function POST(request: Request) {
  const caller = await verifyAuthedCaller(request);
  if (!caller) return NextResponse.json({ error: "Inicia sesión." }, { status: 401 });
  const { bookingId: rawBookingId, action } = await readBody(request);
  const bookingId = docId(rawBookingId);
  if (!bookingId || !["checkin", "noshow"].includes(action)) return NextResponse.json({ error: "Solicitud no válida." }, { status: 400 });

  const limited = await tooManyRequests(`checkin_${caller.uid}`, 60, 60_000);
  if (limited) return limited;

  const db = adminDb();
  const ref = db.collection("bookings").doc(String(bookingId));
  const first = (await ref.get()).data();
  if (!first) return NextResponse.json({ error: "No se encontró la reserva." }, { status: 404 });
  if (!(await worksAtTenant(caller.uid, first.tenantId))) return NextResponse.json({ error: "No trabajas en este recinto." }, { status: 403 });

  // Lectura, decisión y escritura en una transacción: dos recepcionistas que marcan "no se presentó" a la vez
  // ya no suman dos strikes, y la reserva y el strike se guardan juntos (antes el strike podía fallar en silencio).
  const result = await db.runTransaction(async (tx) => {
    const b = (await tx.get(ref)).data();
    if (!b) return { error: "No se encontró la reserva.", status: 404 } as const;
    const decision = action === "checkin" ? canCheckIn(b) : canMarkNoShow(b);
    if (!decision.ok) return { error: decision.reason, status: 409 } as const;
    if (action === "checkin") {
      tx.update(ref, { checkIn: true, checkInTime: FieldValue.serverTimestamp(), checkInBy: caller.uid, status: "active" });
    } else {
      tx.update(ref, { status: "cancelled", noShow: true, noShowBy: caller.uid, updatedAt: FieldValue.serverTimestamp() });
      if (b.userId) tx.set(db.collection("users").doc(b.userId), { strikes: FieldValue.increment(1), lastStrikeAt: FieldValue.serverTimestamp() }, { merge: true });
    }
    return { booking: b } as const;
  });
  if ("error" in result) return NextResponse.json({ error: result.error }, { status: result.status });
  const b = result.booking;

  // Lo que sigue no cambia el resultado de la acción: si falla queda registrado y se avisa en la respuesta
  const warnings: string[] = [];
  if (action === "noshow") {
    await notifyUser(b.userId, { kind: "no_show", bookingId: String(bookingId), venue: b.tenantName || "el recinto" })
      .catch((e) => console.error("Aviso de inasistencia", bookingId, e));
  }
  await syncBooking(String(bookingId)).catch((e) => { console.error("syncBooking tras check-in", bookingId, e); warnings.push("disponibilidad"); });
  if (b.userId) await recomputePlayer(b.userId).catch((e) => { console.error("recompute tras check-in", b.userId, e); warnings.push("estadísticas"); });
  return NextResponse.json({ ok: true, ...(warnings.length ? { warnings } : {}) });
}
