// Validación de un torneo antes de publicarlo (las fechas son AAAA-MM-DD; las horas HH:MM)
// Campos del torneo que valida el formulario (las fechas son AAAA-MM-DD y las horas HH:MM, así que comparan bien como texto)
export interface TournamentDraft {
  name?: string; sport?: string; tenantId?: string; maxTeams?: number | string; price?: number | string;
  tournamentStartDate?: string; tournamentEndDate?: string;
  registrationStartDate?: string; registrationEndDate?: string;
  startTime?: string; endTime?: string;
}

export function tournamentIssue(f: TournamentDraft): string | null {
  const name = String(f.name ?? "").trim();
  if (!name || name.length < 3) return "Ponle un nombre al torneo (mínimo 3 letras)";
  if (!f.sport) return "Elige el deporte";
  if (!f.tenantId) return "Elige el recinto donde se juega";
  const max = Number(f.maxTeams);
  if (!Number.isFinite(max) || max < 2) return "El torneo necesita al menos 2 equipos";
  const price = Number(f.price);
  if (!Number.isFinite(price) || price < 0) return "La inscripción no puede ser negativa";
  const start = f.tournamentStartDate ?? "";
  if (!start) return "Indica la fecha de inicio del torneo";
  if (f.tournamentEndDate && f.tournamentEndDate < start) return "El torneo no puede terminar antes de empezar";
  if (f.registrationStartDate && f.registrationEndDate && f.registrationEndDate < f.registrationStartDate) return "Las inscripciones no pueden cerrar antes de abrir";
  if (f.registrationEndDate && f.registrationEndDate > start) return "Las inscripciones deben cerrar antes de que empiece el torneo";
  if (f.startTime && f.endTime && f.endTime <= f.startTime) return "La hora de término debe ser posterior a la de inicio";
  return null;
}

// Estado de las inscripciones según el día calendario en Chile (las fechas del torneo son AAAA-MM-DD)
export function registrationState(t: { status?: string; registrationStartDate?: string; registrationEndDate?: string } | null | undefined, now: Date = new Date()): "not_open" | "open" | "closed" {
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Santiago" }).format(now);
  if (t?.status === "finished" || t?.status === "completed") return "closed";
  if (t?.registrationEndDate && today > t.registrationEndDate) return "closed";
  if (t?.registrationStartDate && today < t.registrationStartDate) return "not_open";
  return "open";
}
