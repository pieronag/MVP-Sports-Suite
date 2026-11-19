// Sorteo del fixture: requisitos para empezar y el bolillero (una bolilla a la vez, en par). Sin efectos.
import { shuffle, type FixtureTeam } from "./fixture";

export interface DrawRequirement { key: "teams" | "slots" | "prize"; label: string; ok: boolean; detail: string }

export function drawRequirements(t: { teams?: FixtureTeam[]; maxTeams?: number; prize1?: string }): DrawRequirement[] {
  const n = t.teams?.length || 0, max = Number(t.maxTeams) || 0;
  const prize = String(t.prize1 || "").trim();
  return [
    { key: "teams", label: "Al menos 2 equipos", ok: n >= 2, detail: `${n} inscritos` },
    { key: "slots", label: "Cupos completos", ok: max > 0 ? n >= max : n >= 2, detail: max ? `${n} de ${max}` : `${n}` },
    { key: "prize", label: "Premio definido", ok: !!prize, detail: prize || "Falta el premio del 1° lugar" },
  ];
}

export interface DrawState {
  remaining: FixtureTeam[];                  // bolillas por sacar, en el orden ya sorteado
  drawn: FixtureTeam[];                      // en el orden en que salieron (define el fixture)
  pair: [FixtureTeam | null, FixtureTeam | null]; // par en curso
  pairs: [FixtureTeam, FixtureTeam][];       // pares ya confirmados
}

/** Mezcla los equipos y deja el bolillero listo. `random` se puede fijar en pruebas. */
export const beginDraw = (teams: FixtureTeam[], random: () => number = Math.random): DrawState =>
  ({ remaining: shuffle(teams, random), drawn: [], pair: [null, null], pairs: [] });

export const pairComplete = (s: DrawState) => !!(s.pair[0] && s.pair[1]);
export const drawFinished = (s: DrawState) => s.remaining.length === 0;

/**
 * Saca la siguiente bolilla. Completa el par en curso o empieza uno nuevo.
 * No hace nada mientras el par esté completo: primero hay que confirmarlo con clearPair.
 */
export function drawNext(s: DrawState): DrawState {
  if (!s.remaining.length || pairComplete(s)) return s;
  const [ball, ...remaining] = s.remaining;
  const first = s.pair[0];
  const pair: DrawState["pair"] = first ? [first, ball] : [ball, null];
  const second = pair[1];
  return {
    remaining,
    drawn: [...s.drawn, ball],
    pair,
    pairs: first && second ? [...s.pairs, [first, second]] : s.pairs,
  };
}

/** Confirma el par visible y deja libre el siguiente. */
export const clearPair = (s: DrawState): DrawState => ({ ...s, pair: [null, null] });

/** Con número impar, el último equipo queda sin rival en el sorteo (el fixture le asigna descanso). */
export const leftover = (s: DrawState): FixtureTeam | null => (drawFinished(s) && s.pair[0] && !s.pair[1] ? s.pair[0] : null);

export const initials = (name: string) => name.split(" ").filter(Boolean).map((w) => w[0]).slice(0, 2).join("").toUpperCase();
