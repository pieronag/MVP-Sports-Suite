import "server-only";
import { adminDb } from "@/services/server/firebase-admin";

// Límite de llamadas por clave en una ventana (un documento por clave, sin índices).
// Lectura + escritura simples: una carrera puntual deja pasar una llamada extra, aceptable aquí.
const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;

/** Respuesta 429 lista para devolver, o null si la llamada puede seguir. */
export async function tooManyRequests(key: string, maxCalls: number, windowMs: number, message = "Demasiadas solicitudes. Intenta en un minuto."): Promise<Response | null> {
  return (await allowRequest(key, maxCalls, windowMs)) ? null : Response.json({ error: message }, { status: 429 });
}

/**
 * Presupuesto de pagos por usuario, compartido entre reservas, torneos y academias: 5 por minuto y 30 al día.
 * Cada intento llama a Mercado Pago con la cuenta del recinto; sin tope, una cuenta gratis podía probar tarjetas
 * robadas en serie y hacer suspender la cuenta de Mercado Pago del recinto.
 */
export async function paymentLimit(uid: string): Promise<Response | null> {
  return (await tooManyRequests(`pay_min_${uid}`, 5, MINUTE, "Demasiados intentos de pago. Espera un minuto."))
    || (await tooManyRequests(`pay_day_${uid}`, 30, DAY, "Alcanzaste el límite de intentos de pago de hoy. Escríbenos si necesitas ayuda."));
}

export async function allowRequest(key: string, maxCalls: number, windowMs: number): Promise<boolean> {
  const ref = adminDb().collection("rate_limits").doc(key.replace(/[\/#\[\]]/g, "_").slice(0, 500));
  const now = Date.now();
  const hits: number[] = ((await ref.get()).data()?.hits || []).filter((t: number) => now - t < windowMs);
  if (hits.length >= maxCalls) return false;
  await ref.set({ hits: [...hits, now], updatedAt: now });
  return true;
}
