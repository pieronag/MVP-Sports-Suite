import { NextRequest, NextResponse } from "next/server";
import { adminDb } from "@/services/server/firebase-admin";
import { isValidWebhookSignature, settlePayment } from "@/services/server/mercadopago";
import { allowRequest } from "@/services/server/rateLimit";

// Webhook de Mercado Pago. El registro de pago viaja en ?pid (lo fija nuestra
// preferencia), así que se usa solo el token de ese recinto. Si hay secreto
// configurado se exige la firma x-signature; en todo caso el pago se verifica
// contra la API de MP (referencia + monto) antes de confirmar.
export async function POST(request: NextRequest) {
  const pid = request.nextUrl.searchParams.get("pid") || "";
  const body = await request.json().catch(() => ({}));
  const type = body?.type || request.nextUrl.searchParams.get("type") || request.nextUrl.searchParams.get("topic");
  const paymentId = String(body?.data?.id || request.nextUrl.searchParams.get("data.id") || "");

  if (type !== "payment" || !paymentId || !pid) return NextResponse.json({ ok: true });
  // Cada aviso consulta la API de Mercado Pago: tope por registro de pago para que no se pueda usar en bucle
  if (!/^[A-Za-z0-9_-]{1,128}$/.test(pid)) return NextResponse.json({ ok: true });
  if (!(await allowRequest(`mp_webhook_${pid}`, 10, 60_000))) return NextResponse.json({ ok: false }, { status: 429 });

  const secret = process.env.MERCADOPAGO_WEBHOOK_SECRET
    || (await adminDb().collection("settings_private").doc("global").get()).data()?.mercadopagoWebhookSecret;
  if (secret && !isValidWebhookSignature(request, paymentId, secret)) {
    return NextResponse.json({ ok: false, error: "firma inválida" }, { status: 401 });
  }
  // Sin secreto el aviso no se rechaza (dejaría sin confirmar los pagos que se aprueban más tarde), pero no se
  // puede falsificar un pago: settlePayment lo verifica contra la API de Mercado Pago. Configurar el secreto.
  if (!secret && process.env.NODE_ENV === "production") {
    console.error("MERCADOPAGO_WEBHOOK_SECRET no configurado: los avisos de Mercado Pago no se verifican por firma.");
  }

  try {
    const { result } = await settlePayment(pid, paymentId);
    return NextResponse.json({ ok: true, result });
  } catch (error) {
    console.error("MercadoPago Webhook Error:", error);
    // 500 => MP reintenta la notificación
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
