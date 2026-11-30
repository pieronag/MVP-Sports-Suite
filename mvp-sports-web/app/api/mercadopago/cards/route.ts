import { NextResponse } from "next/server";
import { verifyAuthedCaller } from "@/services/server/server-auth";
import { docId } from "@/services/server/http";
import { getCardSetup, PaymentError } from "@/services/server/mercadopago";
import { tooManyRequests } from "@/services/server/rateLimit";

// Datos para inicializar el Card Payment Brick: Public Key del recinto y tarjetas guardadas del jugador
export async function GET(request: Request) {
  const caller = await verifyAuthedCaller(request);
  if (!caller) return NextResponse.json({ error: "Inicia sesión para pagar" }, { status: 401 });
  const limited = await tooManyRequests(`cards_${caller.uid}`, 20, 60_000);
  if (limited) return limited;
  const tenantId = docId(new URL(request.url).searchParams.get("tenantId"));
  if (!tenantId) return NextResponse.json({ error: "Falta el recinto" }, { status: 400 });
  try {
    return NextResponse.json(await getCardSetup(caller.uid, caller.email, tenantId));
  } catch (e: any) {
    if (e instanceof PaymentError) return NextResponse.json({ error: e.message }, { status: e.status });
    console.error("mp cards", e);
    return NextResponse.json({ error: "No se pudo preparar el pago" }, { status: 500 });
  }
}
