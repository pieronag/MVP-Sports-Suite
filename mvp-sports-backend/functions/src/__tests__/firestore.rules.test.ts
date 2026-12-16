// Pruebas de reglas Firestore (requiere el emulador: Java 21 + firebase-tools).
// Ejecutar desde mvp-sports-backend:
//   npx firebase-tools emulators:exec --only firestore "cd functions && npx vitest run src/__tests__/firestore.rules.test.ts"
import {readFileSync} from "fs";
import {resolve} from "path";
import {afterAll, beforeAll, beforeEach, describe, it} from "vitest";
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  RulesTestEnvironment,
} from "@firebase/rules-unit-testing";
import {deleteDoc, doc, getDoc, setDoc, updateDoc} from "firebase/firestore";

let env: RulesTestEnvironment;

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: "mvp-sports-rules-test",
    firestore: {rules: readFileSync(resolve(__dirname, "../../../firestore.rules"), "utf8")},
  });
});

afterAll(async () => env?.cleanup());

beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, "users/player1"), {role: "player"});
    await setDoc(doc(db, "users/managerA"), {role: "manager", tenantIds: ["A"], tenantId: "A"});
    await setDoc(doc(db, "users/ownerA"), {role: "owner"});
    await setDoc(doc(db, "tenants/A"), {name: "Recinto A", ownerId: "ownerA"});
    await setDoc(doc(db, "tenants/B"), {name: "Recinto B", ownerId: "ownerB"});
    await setDoc(doc(db, "courts/cA"), {tenantId: "A", name: "Cancha 1"});
    await setDoc(doc(db, "courts/cB"), {tenantId: "B", name: "Cancha 1"});
    await setDoc(doc(db, "bookings/bA"), {tenantId: "A", userId: "player1", paymentStatus: "pending", totalPrice: 20000});
    await setDoc(doc(db, "tenant_secrets/A"), {mercadopagoAccessToken: "APP_USR-x"});
  });
});

const as = (uid: string) => env.authenticatedContext(uid).firestore();

describe("roles", () => {
  it("un jugador no puede hacerse superadmin", async () => {
    await assertFails(updateDoc(doc(as("player1"), "users/player1"), {role: "superadmin"}));
  });
  it("un jugador sí puede editar su nombre", async () => {
    await assertSucceeds(updateDoc(doc(as("player1"), "users/player1"), {displayName: "Nuevo"}));
  });
  // La cuenta propia se elimina por /api/account/delete (el servidor limpia Auth y datos); desde el cliente nadie borra perfiles
  it("un jugador no borra perfiles desde el cliente, ni el suyo ni uno ajeno", async () => {
    await assertFails(deleteDoc(doc(as("player1"), "users/managerA")));
    await assertFails(deleteDoc(doc(as("player1"), "users/player1")));
  });
  it("registro propio solo como jugador", async () => {
    await assertFails(setDoc(doc(as("nuevo"), "users/nuevo"), {role: "owner"}));
    await assertSucceeds(setDoc(doc(as("nuevo2"), "users/nuevo2"), {role: "player", status: "active"}));
  });
});

describe("secretos", () => {
  it("nadie lee tenant_secrets desde el cliente", async () => {
    await assertFails(getDoc(doc(as("ownerA"), "tenant_secrets/A")));
    await assertFails(getDoc(doc(env.unauthenticatedContext().firestore(), "tenant_secrets/A")));
  });
  it("no se guardan tokens en tenants", async () => {
    await assertFails(updateDoc(doc(as("ownerA"), "tenants/A"), {mercadopagoAccessToken: "APP_USR-y"}));
  });
});

describe("alcance por recinto", () => {
  it("manager de A edita canchas de A pero no de B", async () => {
    await assertSucceeds(updateDoc(doc(as("managerA"), "courts/cA"), {name: "Cancha 1 techada"}));
    await assertFails(updateDoc(doc(as("managerA"), "courts/cB"), {name: "hack"}));
  });
  it("owner de A edita su recinto pero no el B", async () => {
    await assertSucceeds(updateDoc(doc(as("ownerA"), "tenants/A"), {phone: "+56911111111"}));
    await assertFails(updateDoc(doc(as("ownerA"), "tenants/B"), {phone: "+56900000000"}));
  });
});

describe("reservas", () => {
  // Las reservas de cancha solo las crea el servidor tras verificar el pago; el jugador solo registra partidos internos
  it("un jugador no crea reservas de cancha, ni pagadas ni pendientes", async () => {
    await assertFails(setDoc(doc(as("player1"), "bookings/x"), {tenantId: "A", userId: "player1", paymentStatus: "paid"}));
    await assertFails(setDoc(doc(as("player1"), "bookings/y"), {tenantId: "A", userId: "player1", paymentStatus: "pending"}));
    await assertSucceeds(setDoc(doc(as("player1"), "bookings/z"), {userId: "player1", isInternalMatch: true}));
  });
  it("un jugador no marca su reserva como pagada", async () => {
    await assertFails(updateDoc(doc(as("player1"), "bookings/bA"), {paymentStatus: "paid"}));
  });
  // El estado de pago lo fija solo el servidor (webhook de Mercado Pago); el personal sí edita notas
  it("el manager no cambia el pago a mano pero sí edita la reserva de su recinto", async () => {
    await assertFails(updateDoc(doc(as("managerA"), "bookings/bA"), {paymentStatus: "paid"}));
    await assertSucceeds(updateDoc(doc(as("managerA"), "bookings/bA"), {notes: "Llega 10 minutos tarde"}));
  });
});

describe("permisos por plan", () => {
  beforeEach(async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      const db = ctx.firestore();
      await setDoc(doc(db, "users/managerB"), {role: "manager", tenantIds: ["B"], tenantId: "B"});
      await setDoc(doc(db, "tenants/A"), {name: "Recinto A", ownerId: "ownerA", features: {tournaments: false, academy: false}});
      await setDoc(doc(db, "tenants/B"), {name: "Recinto B", ownerId: "ownerB", features: {tournaments: true, academy: true}});
    });
  });
  it("un recinto sin el permiso no crea torneos ni academias", async () => {
    await assertFails(setDoc(doc(as("managerA"), "tournaments/t1"), {tenantId: "A", name: "Copa"}));
    await assertFails(setDoc(doc(as("managerA"), "academy_classes/a1"), {tenantId: "A", name: "Clase"}));
  });
  it("un recinto Club sí crea torneos y academias", async () => {
    await assertSucceeds(setDoc(doc(as("managerB"), "tournaments/t2"), {tenantId: "B", name: "Copa"}));
    await assertSucceeds(setDoc(doc(as("managerB"), "academy_classes/a2"), {tenantId: "B", name: "Clase"}));
  });
  it("sin recinto asignado no se crea un torneo", async () => {
    await assertFails(setDoc(doc(as("managerA"), "tournaments/t3"), {ownerId: "managerA", name: "Copa"}));
  });
});

describe("prueba gratis y garantía", () => {
  beforeEach(async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), "users/ownerC"), {role: "owner", tenantIds: ["C"], tenantId: "C"});
      await setDoc(doc(ctx.firestore(), "tenants/C"), {name: "Recinto C", ownerId: "ownerC", trialEndsAt: new Date("2026-01-01")});
    });
  });
  it("el dueño no alarga su prueba ni se marca la garantía", async () => {
    await assertFails(updateDoc(doc(as("ownerC"), "tenants/C"), {trialEndsAt: new Date("2030-01-01")}));
    await assertFails(updateDoc(doc(as("ownerC"), "tenants/C"), {guaranteeWaiverMonth: "2026-02"}));
    await assertSucceeds(updateDoc(doc(as("ownerC"), "tenants/C"), {description: "Nuevo texto"}));
  });
});

describe("equipos, reseñas y disponibilidad", () => {
  beforeEach(async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), "teams/t1"), {ownerId: "captain", members: ["captain", "player1"], joinRequests: []});
    });
  });
  it("un jugador pide unirse pero no se agrega como miembro", async () => {
    await assertSucceeds(updateDoc(doc(as("player2"), "teams/t1"), {joinRequests: ["player2"]}));
    await assertFails(updateDoc(doc(as("player2"), "teams/t1"), {members: ["captain", "player1", "player2"]}));
  });
  it("un miembro puede salir del equipo", async () => {
    await assertSucceeds(updateDoc(doc(as("player1"), "teams/t1"), {members: ["captain"]}));
  });
  it("no se crea un equipo a nombre de otro", async () => {
    await assertFails(setDoc(doc(as("player1"), "teams/t2"), {ownerId: "captain", members: ["captain"]}));
  });
  // Las reseñas se crean por /api/reviews (valida que jugó, una por reserva); desde el cliente no se escriben
  it("nadie escribe reseñas desde el cliente", async () => {
    await assertFails(setDoc(doc(as("player1"), "reviews/r1"), {bookingId: "bA", userId: "player1", rating: 5}));
    await assertFails(setDoc(doc(as("player2"), "reviews/r2"), {bookingId: "bA", userId: "player2", rating: 1}));
  });
  it("un jugador no lee reservas ajenas pero sí la disponibilidad", async () => {
    await assertFails(getDoc(doc(as("player2"), "bookings/bA")));
    await assertSucceeds(getDoc(doc(as("player2"), "court_slots/cA_2026-10-10")));
  });
});
