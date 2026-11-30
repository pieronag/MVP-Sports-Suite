import { NextResponse } from "next/server";
import { verifyAuthedCaller, getUserRole, SUPER_ADMIN_ROLES } from "@/services/server/server-auth";
import { allowRequest } from "@/services/server/rateLimit";
import { readBody } from "@/services/server/http";
import { recomputePlayer } from "@/services/server/gamification";

// Recalcula XP, nivel y logros desde las reservas. Es idempotente: solo lee datos del servidor.
export async function POST(request: Request) {
  const caller = await verifyAuthedCaller(request);
  if (!caller) return NextResponse.json({ error: "Inicia sesión." }, { status: 401 });
  if (!(await allowRequest(`recompute_${caller.uid}`, 20, 60_000))) {
    return NextResponse.json({ error: "Demasiadas solicitudes. Intenta en un minuto." }, { status: 429 });
  }
  const body = await readBody(request);
  const requested = [...new Set<string>((Array.isArray(body?.uids) ? body.uids : [caller.uid]).filter((u: unknown) => typeof u === "string" && /^[A-Za-z0-9_-]{6,128}$/.test(u)))].slice(0, 25);
  // Un jugador solo recalcula su propia cuenta; recalcular a otros (en lote) es tarea de la administración.
  // Los resultados de partidos ya recalculan a los participantes desde /api/bookings/result.
  const role = requested.some((u) => u !== caller.uid) ? await getUserRole(caller.uid) : null;
  const uids = role && SUPER_ADMIN_ROLES.includes(role) ? requested : [caller.uid];
  const results = await Promise.all(uids.map((u) => recomputePlayer(u).catch((e) => { console.error("recompute", u, e); return null; })));
  return NextResponse.json({ ok: true, updated: results.filter(Boolean).length });
}
