// Resultado de un partido en una reserva real: lo valida el servidor antes de guardarlo, porque da XP a
// todos los que aparecen. Sin efectos; lo usa /api/bookings/result.
import { reportIssue, reportPayload, type ReportDraft } from "./playerStats";

export const MAX_ROSTER = 30;
const SIDES = new Set(["A", "B", "N"]);
const OUTCOMES = new Set(["win", "loss", "draw"]);
const WINNERS = new Set(["A", "B", "draw"]);
const isId = (v: unknown): v is string => typeof v === "string" && /^[A-Za-z0-9_-]{6,128}$/.test(v);

/** El borrador tal como llega del navegador → uno con forma y tipos seguros, o null si no sirve. */
export function sanitizeDraft(raw: unknown): ReportDraft | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const assignments: ReportDraft["assignments"] = {};
  for (const [id, side] of Object.entries((r.assignments as Record<string, unknown>) || {})) {
    if (isId(id) && typeof side === "string" && SIDES.has(side)) assignments[id] = side as "A" | "B" | "N";
  }
  const teamGoals: Record<string, number> = {};
  for (const [id, g] of Object.entries((r.teamGoals as Record<string, unknown>) || {})) {
    if (isId(id) && Number.isFinite(Number(g))) teamGoals[id] = Number(g);
  }
  if (Object.keys(assignments).length > MAX_ROSTER) return null;
  return {
    outcome: OUTCOMES.has(String(r.outcome)) ? (r.outcome as ReportDraft["outcome"]) : "draw",
    goals: Number(r.goals) || 0,
    mvp: r.mvp === true,
    teamId: typeof r.teamId === "string" && /^[A-Za-z0-9_-]{1,128}$/.test(r.teamId) ? r.teamId : "",
    assignments, teamGoals,
    winner: WINNERS.has(String(r.winner)) ? (r.winner as ReportDraft["winner"]) : "draw",
  };
}

export interface ResultContext {
  uid: string;                 // quien anota: el titular de la reserva
  sport: string;
  teamMembers: string[] | null; // miembros del equipo elegido (null si no hay equipo o no existe)
  names: Record<string, unknown>;
  mvpUserId: unknown;
}

/**
 * Decide si el resultado se puede guardar y arma los datos. Con equipo: todos los que juegan deben ser del
 * equipo (y quien anota también), así nadie puede sumar o restar XP a una cuenta ajena al equipo.
 */
export function buildResult(draft: ReportDraft, ctx: ResultContext): { error: string } | { data: Record<string, unknown> } {
  if (draft.teamId) {
    if (!ctx.teamMembers) return { error: "El equipo no existe." };
    const members = new Set(ctx.teamMembers);
    if (!members.has(ctx.uid)) return { error: "Solo puedes anotar resultados de un equipo al que perteneces." };
    const strangers = Object.keys(draft.assignments).filter((id) => draft.assignments[id] !== "N" && !members.has(id));
    if (strangers.length) return { error: "Hay jugadores que no son del equipo." };
    const issue = reportIssue(draft, ctx.uid);
    if (issue) return { error: issue };
  }
  const roster = new Set(Object.keys(draft.assignments).filter((id) => draft.assignments[id] !== "N"));
  // Solo se guardan goles de quienes jugaron
  const cleanDraft: ReportDraft = { ...draft, teamGoals: Object.fromEntries(Object.entries(draft.teamGoals).filter(([id]) => roster.has(id))) };
  const mvp = draft.teamId ? (isId(ctx.mvpUserId) && roster.has(ctx.mvpUserId) ? ctx.mvpUserId : null) : (draft.mvp ? ctx.uid : null);
  const names = Object.fromEntries([...roster].map((id) => [id, String(ctx.names?.[id] ?? "").slice(0, 60)]));
  return { data: reportPayload(cleanDraft, ctx.uid, ctx.sport, names, mvp) };
}
