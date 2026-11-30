import { describe, it, expect } from "vitest";
import { buildResult, sanitizeDraft, MAX_ROSTER } from "../utils/matchResult";
import { computeProgress, normalizeSettings } from "../utils/gamificationCalc";

const ME = "uid_me_001", MATE = "uid_mate_02", RIVAL = "uid_rival_3", STRANGER = "uid_stranger";
const teamDraft = (assignments: Record<string, string>, teamGoals: Record<string, number> = {}) =>
  sanitizeDraft({ teamId: "team1", assignments, teamGoals, outcome: "win", goals: 0, mvp: false, winner: "A" })!;
const ctx = (over = {}) => ({ uid: ME, sport: "Fútbol", teamMembers: [ME, MATE, RIVAL], names: {}, mvpUserId: null, ...over });

describe("resultado de partido en reserva real", () => {
  it("rechaza jugadores que no son del equipo (no se puede regalar ni quitar XP a cuentas ajenas)", () => {
    const r = buildResult(teamDraft({ [ME]: "A", [STRANGER]: "B" }), ctx());
    expect(r).toEqual({ error: "Hay jugadores que no son del equipo." });
  });

  it("rechaza a quien anota si no es del equipo", () => {
    const r = buildResult(teamDraft({ [MATE]: "A", [RIVAL]: "B" }), ctx({ uid: STRANGER }));
    expect("error" in r).toBe(true);
  });

  it("el MVP debe haber jugado y los goles solo cuentan para quienes jugaron", () => {
    const r = buildResult(teamDraft({ [ME]: "A", [RIVAL]: "B", [MATE]: "N" }, { [ME]: 2, [MATE]: 9 }), ctx({ mvpUserId: MATE }));
    if ("error" in r) throw new Error(r.error);
    expect(r.data.mvpUserId).toBeNull();
    expect(r.data.teamStats).toEqual({ [ME]: 2 });
    expect(r.data.participantIds).toEqual([ME, RIVAL]);
    expect(r.data.winnerTeam).toBe("A");
  });

  it("descarta lados, ids y planteles inválidos", () => {
    expect(sanitizeDraft({ assignments: { "../x": "A", [ME]: "Z" } })!.assignments).toEqual({});
    const huge = Object.fromEntries(Array.from({ length: MAX_ROSTER + 1 }, (_, i) => [`uid_${String(i).padStart(4, "0")}`, "A"]));
    expect(sanitizeDraft({ assignments: huge })).toBeNull();
    expect(sanitizeDraft(null)).toBeNull();
  });
});

describe("XP por deporte", () => {
  it("usa los puntos del deporte de la reserva, no el deporte principal del perfil", () => {
    const cfg = normalizeSettings({ sportsOverrides: { tenis: { xpPerMatch: 1000 } } });
    const booking = { userId: ME, sport: "Fútbol", checkIn: true, status: "completed", date: new Date("2026-11-10T20:00:00Z"), startTime: "17:00" };
    const asFutbol = computeProgress(ME, { mainSport: "Fútbol" }, [booking], cfg).xp;
    const asTenis = computeProgress(ME, { mainSport: "Tenis" }, [booking], cfg).xp;
    expect(asTenis).toBe(asFutbol);
  });
});
