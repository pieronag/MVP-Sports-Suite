import { describe, it, expect } from "vitest";
import { isBlockedStatus } from "../utils/accountStatus";

describe("estado de cuenta", () => {
  it("bloquea suspendidas, inactivas y deshabilitadas (antes el servidor solo miraba 'inactive')", () => {
    expect(["suspended", "inactive", "disabled", " Suspended ", "suspendido"].every(isBlockedStatus)).toBe(true);
  });
  it("deja operar a las activas y a las cuentas sin estado", () => {
    expect([undefined, "", "active", "activo"].some(isBlockedStatus)).toBe(false);
  });
});
