import { describe, it, expect } from "vitest";
import { courtLimitError, maxCourtsFor } from "../utils/planLimits";

describe("límite de canchas por plan", () => {
  it("Básico hasta 4, Pro hasta 8, Club sin tope", () => {
    expect(maxCourtsFor("basic")).toBe(4);
    expect(maxCourtsFor("PRO")).toBe(8);
    expect(maxCourtsFor("elite")).toBe(Infinity);
    expect(maxCourtsFor(undefined)).toBe(Infinity);
  });
  it("bloquea la cancha que pasa el tope y sugiere el plan siguiente", () => {
    expect(courtLimitError("basic", 3)).toBeNull();
    expect(courtLimitError("basic", 4)).toMatch(/hasta 4 canchas.*Pro/);
    expect(courtLimitError("pro", 8)).toMatch(/hasta 8 canchas.*Club/);
    expect(courtLimitError("elite", 40)).toBeNull();
  });
});
