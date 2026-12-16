import { auth } from "@/services/client/firebase";

// POST a una ruta de API propia con el token de sesión (si hay). Lanza Error con el mensaje del servidor.
// Error de la API con su código HTTP: 4xx es una respuesta del servidor (no reintentar por otra vía), 5xx una falla
export class ApiError extends Error {
  constructor(message: string, public status: number) { super(message); this.name = "ApiError"; }
}

export async function postApi<T = unknown>(path: string, body: unknown): Promise<T> {
  const token = await auth.currentUser?.getIdToken().catch(() => undefined);
  const res = await fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(data?.error || `Error ${res.status}`, res.status);
  return data as T;
}

// Recalcula horarios ocupados/reseña tras escribir una reserva. No bloquea el flujo (la reserva ya se guardó),
// pero devuelve false si falló para que la pantalla pueda avisar, y lo deja en la consola como error.
export async function syncBookingSlots(bookingId: string, prev?: { courtId?: string; date?: unknown; startTime?: string } | null): Promise<boolean> {
  const p = prev ? { courtId: prev.courtId, startTime: prev.startTime, date: serializeDate(prev.date) } : undefined;
  try {
    await postApi("/api/bookings/sync", { bookingId, prev: p });
    return true;
  } catch (e) {
    console.error("syncBookingSlots", bookingId, e);
    return false;
  }
}

function serializeDate(d: unknown): unknown {
  if (!d) return d;
  if (d instanceof Date) return d.toISOString();
  const ts = d as { toDate?: () => Date; seconds?: unknown };
  if (typeof ts.toDate === "function") return ts.toDate().toISOString();
  if (typeof ts.seconds === "number") return new Date(ts.seconds * 1000).toISOString();
  return d;
}

export async function getApi<T = unknown>(path: string): Promise<T> {
  const token = await auth.currentUser?.getIdToken().catch(() => undefined);
  const res = await fetch(path, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.error || `Error ${res.status}`);
  return data as T;
}
