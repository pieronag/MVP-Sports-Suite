/**
 * Clave de idempotencia para reembolsos en Mercado Pago.
 * Sin fallos previos se reutiliza la clave base: si la primera llamada llegó a Mercado Pago, un reintento
 * automático no devuelve dos veces el dinero. Tras cada fallo registrado se usa una clave nueva, porque
 * Mercado Pago repite la respuesta guardada para una misma clave y el reintento manual nunca avanzaría.
 */
export function refundIdempotencyKey(baseKey: string, failedAttempts: number): string {
  const attempts = Number.isFinite(failedAttempts) && failedAttempts > 0 ? Math.floor(failedAttempts) : 0;
  return attempts === 0 ? baseKey : `${baseKey}-r${attempts}`;
}
