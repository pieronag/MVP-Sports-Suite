import { NextResponse } from "next/server";
import { adminDb } from "@/services/server/firebase-admin";
import { verifyAuthedCaller } from "@/services/server/server-auth";
import { allowRequest } from "@/services/server/rateLimit";
import { readBody, docId } from "@/services/server/http";
import { recomputePlayer } from "@/services/server/gamification";
import { buildResult, sanitizeDraft } from "@/utils/matchResult";

// Resultado de un partido en una reserva real (con recinto). Da XP a todos los que jugaron, por eso lo escribe
// el servidor: las reglas de Firestore ya no dejan al navegador tocar esos campos.
export async function POST(request: Request) {
  const caller = await verifyAuthedCaller(request);
  if (!caller) return NextResponse.json({ error: "Inicia sesión." }, { status: 401 });
  if (!(await allowRequest(`result_${caller.uid}`, 10, 60_000))) {
    return NextResponse.json({ error: "Demasiadas solicitudes. Intenta en un minuto." }, { status: 429 });
  }
  const body = await readBody(request);
  const bookingId = docId(body.bookingId);
  const draft = sanitizeDraft(body.draft);
  if (!bookingId || !draft) return NextResponse.json({ error: "Datos del resultado incompletos." }, { status: 400 });

  const db = adminDb();
  const ref = db.collection("bookings").doc(bookingId);
  const booking = (await ref.get()).data();
  if (!booking || booking.userId !== caller.uid) return NextResponse.json({ error: "No puedes anotar el resultado de este partido." }, { status: 403 });
  if (booking.isInternalMatch) return NextResponse.json({ error: "Los partidos internos se anotan desde la app." }, { status: 400 });
  if (booking.status === "cancelled" || booking.status === "rejected" || booking.noShow === true) {
    return NextResponse.json({ error: "La reserva está anulada." }, { status: 409 });
  }
  if (!(booking.checkIn || booking.checkOut || booking.status === "completed")) {
    return NextResponse.json({ error: "Podrás anotar el resultado cuando el recinto registre tu ingreso." }, { status: 409 });
  }

  const team = draft.teamId ? (await db.collection("teams").doc(draft.teamId).get()).data() : null;
  const teamMembers = team ? [...new Set<string>([...(team.members || []), team.ownerId].filter(Boolean))] : null;
  const built = buildResult(draft, { uid: caller.uid, sport: booking.sport || "Fútbol", teamMembers, names: body.names || {}, mvpUserId: body.mvpUserId });
  if ("error" in built) return NextResponse.json({ error: built.error }, { status: 400 });

  // Quienes estaban en el resultado anterior también se recalculan (si alguien salió, pierde ese partido)
  const before = new Set<string>([...(booking.participantIds || []), ...Object.keys(booking.teamAssignments || {})]);
  await ref.update({ ...built.data, resultBy: caller.uid, resultAt: new Date() });
  const uids = [...new Set<string>([caller.uid, ...((built.data.participantIds as string[]) || []), ...before])];
  const failed: string[] = [];
  await Promise.all(uids.map((u) => recomputePlayer(u).catch((e) => { console.error("recompute", u, e); failed.push(u); })));
  return NextResponse.json({ ok: true, statsUpdated: failed.length === 0 });
}
