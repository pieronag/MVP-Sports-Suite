// Cálculo puro de experiencia, nivel y logros a partir de las reservas (sin acceso a la base).
/* eslint-disable @typescript-eslint/no-explicit-any -- trabaja con documentos crudos de Firestore */

export const DEFAULT_TIERS = { bronze: 0, silver: 1000, gold: 3000, platinum: 6000, diamond: 10000, elite: 15000, legend: 25000 };
const TIER_NAMES: [keyof typeof DEFAULT_TIERS, string][] = [
  ["legend", "LEYENDA"], ["elite", "ÉLITE"], ["diamond", "DIAMANTE"], ["platinum", "PLATINO"], ["gold", "ORO"], ["silver", "PLATA"],
];
const BADGE_ALIAS: Record<string, string> = { goals: "scorer", assists: "playmaker", clean_sheets: "defender", won: "wins", played: "experience", sports_played: "multi_sport", loyalty: "loyal" };

export type GamificationConfig = ReturnType<typeof normalizeSettings>;

// settings/global de Firestore → configuración con valores por defecto
export function normalizeSettings(s: any = {}) {
  const g = s.gamification || {};
  return {
    xp: {
      match: g.xpPerMatch ?? 100, checkin: g.xpPerCheckin ?? 50, win: g.xpPerWin ?? 150, loss: g.xpPerLoss ?? 50,
      goal: g.xpPerGoal ?? 25, assist: g.xpPerAssist ?? 15, mvp: g.xpPerMvp ?? 200, noShow: g.xpPerNoShow ?? 150,
    },
    sportsOverrides: s.sportsOverrides || g.sportsOverrides || {},
    tiers: { ...DEFAULT_TIERS, ...(s.tiers || g.tiers || {}) },
    badges: s.badges || g.badges || {},
    badgeXp: s.badgeXpValues || g.badgeXpValues || { bronze: 50, silver: 150, gold: 500 },
  };
}

const norm = (x: string) => String(x || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
export const MAX_PER_MATCH = 15;
const capPerMatch = (v: unknown) => Math.min(MAX_PER_MATCH, Math.max(0, Math.floor(Number(v) || 0)));
const toDate = (d: any): Date | null => (d?.toDate ? d.toDate() : d ? new Date(d) : null);

/**
 * Puntos por acción. La configuración por deporte se toma del deporte de la reserva; el deporte principal
 * del perfil (que el jugador edita libremente) solo es el respaldo cuando la reserva no dice deporte.
 * Antes se tomaba siempre del perfil: cambiarlo a un deporte con más puntos recalculaba toda su experiencia.
 */
export function xpValues(user: any, cfg: GamificationConfig, sport?: string) {
  const ov = cfg.sportsOverrides[norm(sport || user?.mainSport || "futbol")] || {};
  return {
    match: ov.xpPerMatch ?? cfg.xp.match, checkin: ov.xpPerCheckin ?? cfg.xp.checkin, win: ov.winXP ?? cfg.xp.win, loss: ov.lossXP ?? cfg.xp.loss,
    goal: ov.goalXP ?? cfg.xp.goal, assist: ov.assistXP ?? cfg.xp.assist, mvp: ov.xpPerMvp ?? cfg.xp.mvp, noShow: ov.xpPerNoShow ?? cfg.xp.noShow,
  };
}

export type BookingXp =
  | { counts: true; xp: number; outcome: "win" | "loss" | "draw" | null; goals: number; assists: number; mvp: boolean; checkIn: boolean }
  | { counts: false; xp: number; reason: "no-show" | "cancelled" | "internal" | "not-verified" };

/**
 * Lo que una reserva le suma (o resta) a este jugador, con las mismas reglas que computeProgress.
 * La suma de las que cuentan, más el bono de logros, da su XP total.
 */
export function bookingXp(b: any, uid: string, user: any, cfg: GamificationConfig): BookingXp {
  const x = xpValues(user, cfg, b.sport);
  const mine = b.userId === uid;
  if (b.status === "no-show" || b.paymentStatus === "no-show" || b.noShow === true) return { counts: false, xp: mine ? -x.noShow : 0, reason: "no-show" };
  if (b.status === "cancelled" || b.status === "rejected") return { counts: false, xp: 0, reason: "cancelled" };
  if (b.isInternalMatch) return { counts: false, xp: 0, reason: "internal" };
  if (!(b.checkIn || b.checkOut || b.status === "completed")) return { counts: false, xp: 0, reason: "not-verified" };
  const team = b.teamAssignments?.[uid];
  let outcome: "win" | "loss" | "draw" | null = null;
  if (team === "A" || team === "B") outcome = b.winnerTeam === team ? "win" : b.winnerTeam && b.winnerTeam !== "draw" ? "loss" : b.winnerTeam === "draw" ? "draw" : null;
  else if (mine && b.matchOutcome) outcome = b.matchOutcome === "win" ? "win" : b.matchOutcome === "loss" ? "loss" : "draw";
  const goals = capPerMatch(b.teamStats?.[uid] ?? (mine ? b.goals : 0));
  const assists = capPerMatch(b.teamAssists?.[uid] ?? (mine ? b.assists : 0));
  const mvp = b.mvpUserId === uid || (mine && !!b.isMVP && !b.mvpUserId);
  const checkIn = mine && !!b.checkIn;
  const xp = x.match + (checkIn ? x.checkin : 0) + (outcome === "win" ? x.win : outcome === "loss" ? -x.loss : 0)
    + goals * x.goal + assists * x.assist + (mvp ? x.mvp : 0);
  return { counts: true, xp, outcome, goals, assists, mvp, checkIn };
}

export function computeProgress(uid: string, user: any, bookings: any[], cfg: GamificationConfig, now = Date.now()) {
  const st = { played: 0, won: 0, lost: 0, goals: 0, assists: 0, mvps: 0, checkins: 0, noShows: 0, morning: 0, night: 0, weekend: 0 };
  const sports = new Set<string>();
  let xp = 0;
  for (const b of bookings) {
    const mine = b.userId === uid;
    const noShow = b.status === "no-show" || b.paymentStatus === "no-show" || b.noShow === true;
    if (noShow) { if (mine) st.noShows++; }
    // La experiencia de cada reserva (con los puntos de su deporte) la calcula bookingXp
    xp += bookingXp(b, uid, user, cfg).xp;
    if (noShow) continue;
    if (b.status === "cancelled" || b.status === "rejected") continue;
    const start = toDate(b.date);
    // Solo da experiencia lo verificado en un recinto: ingreso registrado por el personal (check-in).
    // Los partidos internos los anota el propio jugador: se muestran en sus estadísticas pero no suman XP.
    if (b.isInternalMatch) continue;
    const happened = b.checkIn || b.checkOut || b.status === "completed";
    if (!happened) continue;

    st.played++;
    if (mine && b.checkIn) st.checkins++;
    if (b.sport) sports.add(norm(b.sport));
    const hour = Number(String(b.startTime || "").split(":")[0]);
    if (!isNaN(hour)) { if (hour >= 6 && hour < 12) st.morning++; if (hour >= 19) st.night++; }
    if (start && ["Sat", "Sun"].includes(new Intl.DateTimeFormat("en-US", { timeZone: "America/Santiago", weekday: "short" }).format(start))) st.weekend++;

    const team = b.teamAssignments?.[uid];
    if (team === "A" || team === "B") {
      if (b.winnerTeam === team) st.won++; else if (b.winnerTeam && b.winnerTeam !== "draw") st.lost++;
    } else if (mine && b.matchOutcome) {
      if (b.matchOutcome === "win") st.won++; else if (b.matchOutcome === "loss") st.lost++;
    }
    // Goles y asistencias los informan los jugadores: se acotan por partido para que no se inflen
    st.goals += capPerMatch(b.teamStats?.[uid] ?? (mine ? b.goals : 0));
    st.assists += capPerMatch(b.teamAssists?.[uid] ?? (mine ? b.assists : 0));
    if (b.mvpUserId === uid || (mine && b.isMVP && !b.mvpUserId)) st.mvps++;
  }

  const created = toDate(user.createdAt);
  const loyal = created ? Math.max(0, Math.floor((now - created.getTime()) / (30 * 86_400_000))) : 0;
  const values: Record<string, number> = {
    scorer: st.goals, playmaker: st.assists, wins: st.won, mvp: st.mvps, experience: st.played, multi_sport: Math.max(1, sports.size),
    morning_player: st.morning, night_player: st.night, weekend_warrior: st.weekend, loyal, stamina: st.played * 60,
  };
  const badges: { id: string; tier: string; value: number }[] = [];
  let badgeXpBonus = 0;
  for (const [rawId, conf] of Object.entries<any>(cfg.badges)) {
    const id = BADGE_ALIAS[rawId] || rawId;
    const v = values[id] || 0;
    if (v <= 0 || badges.some((b) => b.id === id)) continue;
    const tier = ["gold", "silver", "bronze"].find((t) => Number(conf?.[t]) > 0 && v >= Number(conf[t]));
    if (tier) { badges.push({ id, tier, value: v }); badgeXpBonus += Number(cfg.badgeXp[tier]) || 0; }
  }
  xp = Math.max(0, Math.round(xp + badgeXpBonus));

  const tier = TIER_NAMES.find(([k]) => xp >= Number(cfg.tiers[k]))?.[1] || "BRONCE";
  const ovr = Math.floor(40 + Math.min(1, Math.sqrt(xp / (Number(cfg.tiers.legend) || 25000))) * 59);
  return {
    xp, ovr, tier, badges, badgeXpBonus,
    stats: {
      played: st.played, won: st.won, lost: st.lost, goals: st.goals, assists: st.assists, mvps: st.mvps, checkins: st.checkins,
      noShows: st.noShows, sports_played: Math.max(1, sports.size), morning_matches: st.morning, night_matches: st.night, weekend_matches: st.weekend, loyal,
    },
  };
}
