import { describe, it, expect } from "vitest";
import { beginDraw, drawNext, clearPair, pairComplete, drawFinished, leftover, drawRequirements, initials } from "../utils/fixtureDraw";

const teams = ["Rojos", "Azules", "Verdes", "Negros", "Blancos"].map((name, i) => ({ id: `t${i}`, name }));
const fixed = () => 0.5;

describe("fixtureDraw", () => {
  it("requisitos: mínimo de 2 equipos, cupos y premio", () => {
    const short = drawRequirements({ teams: teams.slice(0, 1), maxTeams: 8, prize1: "" });
    expect(short.map((r) => [r.key, r.ok])).toEqual([["teams", false], ["slots", false], ["prize", false]]);
    expect(drawRequirements({ teams, maxTeams: 4, prize1: " Copa " }).every((r) => r.ok)).toBe(true);
  });

  it("bolillas de a dos: el par se completa con la segunda y no avanza hasta confirmarlo", () => {
    let s = beginDraw(teams, fixed);
    s = drawNext(s);
    expect(pairComplete(s)).toBe(false);
    s = drawNext(s);
    expect(pairComplete(s)).toBe(true);
    expect(s.pairs).toHaveLength(1);
    const blocked = drawNext(s);
    expect(blocked).toBe(s); // no se puede sacar otra bolilla sin confirmar el par
    s = drawNext(clearPair(s));
    expect(s.pair[0]?.id).toBe(s.drawn[2].id);
    expect(s.pair[1]).toBeNull();
  });

  it("con número impar, el último equipo queda libre y todos salen una sola vez", () => {
    let s = beginDraw(teams, fixed);
    while (!drawFinished(s)) s = drawNext(pairComplete(s) ? clearPair(s) : s);
    expect(s.pairs).toHaveLength(2);
    expect(leftover(s)?.id).toBe(s.drawn[4].id);
    expect(new Set(s.drawn.map((t) => t.id)).size).toBe(5);
    expect(s.drawn.map((t) => t.id).sort()).toEqual(teams.map((t) => t.id).sort());
  });

  it("iniciales en nombres con varias palabras", () => {
    expect(initials("club deportivo norte")).toBe("CD");
    expect(initials("  ")).toBe("");
  });
});
