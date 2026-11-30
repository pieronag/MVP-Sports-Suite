import { describe, it, expect, vi, beforeEach } from "vitest";

// Base en memoria que imita las consultas usadas por el listado de personal (==, array-contains).
type Row = Record<string, unknown>;
const tables: Record<string, Record<string, Row>> = {};

type Filter = { field: string; op: "==" | "array-contains"; value: unknown };
function queryOf(name: string, filters: Filter[]) {
  const matches = (row: Row) => filters.every(({ field, op, value }) =>
    op === "==" ? row[field] === value : Array.isArray(row[field]) && (row[field] as unknown[]).includes(value));
  return {
    where: (field: string, op: Filter["op"], value: unknown) => queryOf(name, [...filters, { field, op, value }]),
    limit: (_n: number) => queryOf(name, filters),
    get: async () => {
      const docs = Object.entries(tables[name] || {})
        .filter(([, row]) => matches(row))
        .map(([id, row]) => ({ id, data: () => row }));
      return { docs, size: docs.length };
    },
  };
}
const fakeDb = {
  collection: (name: string) => ({
    doc: (id: string) => ({ get: async () => ({ data: () => (tables[name] || {})[id] }) }),
    ...queryOf(name, []),
  }),
};

vi.mock("server-only", () => ({}));
vi.mock("firebase-admin/firestore", () => ({ FieldValue: { serverTimestamp: () => "ts" } }));
vi.mock("@/services/server/firebase-admin", () => ({ adminDb: () => fakeDb, adminAuth: () => ({}) }));

import { listStaffForCaller, StaffError } from "@/services/server/staff";

const ids = (rows: { id: string }[]) => rows.map((r) => r.id).sort();

beforeEach(() => {
  for (const k of Object.keys(tables)) delete tables[k];
  tables.users = {
    owner1: { role: "owner" },
    mgr1: { role: "manager", tenantIds: ["T1"] },
    player1: { role: "player" },
    admin1: { role: "superadmin" },
  };
  tables.tenants = {
    T1: { ownerId: "owner1" },
    T3: { ownerId: "otro", ownerIds: ["owner1"] },
    T2: { ownerId: "otro2" },
  };
  tables.staff = {
    s1: { tenantIds: ["T1"], fullName: "Nuevo", rut: "1-9", email: "a@x.cl", uid: "u1" },
    s2: { tenantId: "T1", fullName: "Antiguo", uid: "u2" },
    s3: { tenantIds: ["T2"], fullName: "Ajeno", uid: "u3" },
    s4: { tenantIds: ["T3", "T1"], fullName: "Compartido", uid: "u4" },
  };
});

describe("listStaffForCaller (alcance del personal por recinto)", () => {
  it("owner sees staff of every venue they own, including legacy docs, without duplicates", async () => {
    const rows = await listStaffForCaller("owner1");
    expect(ids(rows)).toEqual(["s1", "s2", "s4"]);
  });

  it("manager sees only staff of venues assigned to them", async () => {
    const rows = await listStaffForCaller("mgr1");
    expect(ids(rows)).toEqual(["s1", "s2", "s4"]);
  });

  it("platform admin sees all staff", async () => {
    const rows = await listStaffForCaller("admin1");
    expect(ids(rows)).toEqual(["s1", "s2", "s3", "s4"]);
  });

  it("returns only the public fields and never a password", async () => {
    tables.staff.s1.password = "secreto";
    const [row] = (await listStaffForCaller("owner1")).filter((r) => r.id === "s1");
    expect(row).not.toHaveProperty("password");
    expect(row.tenantIds).toEqual(["T1"]);
  });

  it("rejects a player with 403", async () => {
    await expect(listStaffForCaller("player1")).rejects.toBeInstanceOf(StaffError);
    await expect(listStaffForCaller("player1")).rejects.toMatchObject({ status: 403 });
  });
});
