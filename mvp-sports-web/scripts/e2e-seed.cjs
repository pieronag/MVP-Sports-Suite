// Datos de prueba para la suite e2e (tests/e2e). Solo crea y borra cosas marcadas como de prueba:
// cuentas @example.test (correos y claves de .env.local, E2E_*), el recinto "e2e-recinto-prueba",
// su cancha y la reserva "E2ECHECKINAB12CD". No toca recintos ni usuarios reales.
// Uso: node scripts/e2e-seed.cjs           -> crea o actualiza los datos de prueba
//      node scripts/e2e-seed.cjs --clean   -> borra todo lo de prueba (cuentas, recinto y lo que cuelga de él)
const fs = require("fs");
const path = require("path");
const { initializeApp, cert } = require("firebase-admin/app");
const { getAuth } = require("firebase-admin/auth");
const { getFirestore, Timestamp, FieldValue } = require("firebase-admin/firestore");

const root = path.resolve(__dirname, "..");
const env = {};
for (const line of fs.readFileSync(path.join(root, ".env.local"), "utf8").split(/\r?\n/)) {
  const m = line.match(/^([A-Z0-9_]+)="?(.*?)"?$/);
  if (m) env[m[1]] = m[2];
}
initializeApp({ credential: cert(require(path.join(root, "firebase-service-account.json"))) });
const auth = getAuth();
const db = getFirestore();

const TENANT = "e2e-recinto-prueba";
// Recinto ajeno (sin dueño ni personal de prueba) para la reserva del jugador B: el mánager no debe poder tocarla
const OTHER_TENANT = "e2e-recinto-ajeno";
const OTHER_COURT = "e2e-cancha-ajena";
const COURT = "e2e-cancha-prueba";
const BOOKING = "E2ECHECKINAB12CD";
const BOOKING_B = "E2EAJENOZZ99XY";
const CLUB_FEATURES = { analytics: true, marketing: true, topPosition: true, multiRecinto: true, support: true, staff: true, tournaments: true, academy: true };
const ACCOUNTS = [
  { key: "PLAYER", role: "player", name: "Jugador E2E" },
  { key: "PLAYER_B", role: "player", name: "Jugador B E2E" },
  { key: "MANAGER", role: "manager", name: "Manager E2E", tenant: true },
  { key: "OWNER", role: "owner", name: "Dueño E2E" },
  { key: "ADMIN", role: "superadmin", name: "Admin E2E" },
];

for (const a of ACCOUNTS) {
  a.email = env[`E2E_${a.key}_EMAIL`];
  a.password = env[`E2E_${a.key}_PASSWORD`];
  if (!a.email || !a.password) throw new Error(`Falta E2E_${a.key}_EMAIL o _PASSWORD en .env.local`);
  if (!a.email.endsWith("@example.test")) throw new Error(`Por seguridad solo se usan correos @example.test: ${a.key}`);
}

async function upsertUser(a) {
  const existing = await auth.getUserByEmail(a.email).catch(() => null);
  const user = existing
    ? await auth.updateUser(existing.uid, { password: a.password, displayName: a.name, emailVerified: true, disabled: false })
    : await auth.createUser({ email: a.email, password: a.password, displayName: a.name, emailVerified: true });
  const profile = {
    uid: user.uid, email: a.email, fullName: a.name, displayName: a.name, role: a.role, status: "active",
    createdAt: FieldValue.serverTimestamp(), isTestAccount: true,
    ...(a.tenant ? { tenantId: TENANT, tenantIds: [TENANT] } : {}),
  };
  await db.collection("users").doc(user.uid).set(profile, { merge: true });
  return user;
}

// La próxima hora en punto (hora de Chile): dentro de la ventana de check-in, que abre 2 horas antes
function nextHourChile(daysAhead = 0) {
  const d = new Date(Date.now() + 3_600_000 + daysAhead * 86_400_000);
  d.setUTCMinutes(0, 0, 0);
  const hh = new Intl.DateTimeFormat("en-GB", { timeZone: "America/Santiago", hour: "2-digit", hourCycle: "h23" }).format(d);
  return { date: d, startTime: `${hh}:00`, endTime: `${String((Number(hh) + 1) % 24).padStart(2, "0")}:00` };
}

async function seed() {
  const users = {};
  for (const a of ACCOUNTS) users[a.key] = await upsertUser(a);
  const owner = users.OWNER;
  const open = { isOpen: true, open: "09:00", close: "23:59" };
  const schedule = Object.fromEntries(["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"].map((d) => [d, open]));
  const hours = Object.fromEntries(Array.from({ length: 15 }, (_, i) => [`${String(9 + i).padStart(2, "0")}:00`, 20000]));

  await db.collection("tenants").doc(TENANT).set({
    name: "Recinto E2E", ownerId: owner.uid, ownerIds: [owner.uid], ownerName: "Dueño E2E", ownerEmail: owner.email,
    region: "O'Higgins", commune: "Rancagua", address: "Dirección de prueba 123", fullAddress: "Dirección de prueba 123, Rancagua",
    coordinates: { lat: -34.17, lng: -70.74 }, status: "inactive", debtStatus: "ok", planId: "elite", plan: "Club", planPrice: 54990,
    commission: 0, priorityScore: 100, features: CLUB_FEATURES, schedule, openTime: "09:00", closeTime: "23:59",
    sports: ["Pádel"], activeSports: ["Pádel"], pricing: { "Pádel": { weekday: hours, weekend: hours } }, description: "Recinto de prueba para la suite e2e. No es real.",
    // Prueba gratis terminada hace 5 días: la garantía se puede pedir
    trialEndsAt: Timestamp.fromDate(new Date(Date.now() - 5 * 86_400_000)), guaranteeClaimedAt: FieldValue.delete(), guaranteeClaimedBy: FieldValue.delete(), guaranteeWaiverMonth: FieldValue.delete(), guaranteeReason: FieldValue.delete(),
    isTestTenant: true, createdAt: FieldValue.serverTimestamp(),
  }, { merge: true });
  await db.collection("courts").doc(COURT).set({
    tenantId: TENANT, name: "Cancha E2E 1", sport: "Pádel", surface: "Sintético", status: "active", features: [], maintenanceStart: FieldValue.delete(), maintenanceUntil: FieldValue.delete(), createdAt: FieldValue.serverTimestamp(),
  }, { merge: true });

  await db.collection("tenants").doc(OTHER_TENANT).set({
    name: "Recinto Ajeno Prueba", ownerId: "sin-dueno-prueba", ownerIds: ["sin-dueno-prueba"], status: "inactive", planId: "basic",
    features: { staff: false, tournaments: false, academy: false }, sports: ["Pádel"], activeSports: ["Pádel"], schedule,
    description: "Recinto de prueba para la suite e2e. No es real.", isTestTenant: true, createdAt: FieldValue.serverTimestamp(),
  }, { merge: true });
  await db.collection("courts").doc(OTHER_COURT).set({ tenantId: OTHER_TENANT, name: "Cancha Ajena", sport: "Pádel", surface: "Sintético", status: "active", features: [] }, { merge: true });
  const slot = nextHourChile();
  const date = slot.date;
  const slotB = nextHourChile(3);
  await db.collection("bookings").doc(BOOKING_B).set({
    tenantId: OTHER_TENANT, tenantName: "Recinto Ajeno Prueba", courtId: OTHER_COURT, courtName: "Cancha Ajena", sport: "Pádel",
    userId: users.PLAYER_B.uid, clientName: "Jugador B E2E", ownerId: owner.uid,
    date: Timestamp.fromDate(slotB.date), startTime: slotB.startTime, endTime: slotB.endTime, duration: 60, totalPrice: 20000,
    paymentStatus: "paid", paymentMethod: "mercadopago", status: "confirmed", source: "app",
    createdAt: FieldValue.serverTimestamp(), isTestBooking: true,
  }, { merge: true });
  await db.collection("bookings").doc(BOOKING).set({
    tenantId: TENANT, tenantName: "Recinto E2E", courtId: COURT, courtName: "Cancha E2E 1", sport: "Pádel",
    userId: users.PLAYER.uid, clientName: "Jugador E2E", ownerId: owner.uid,
    date: Timestamp.fromDate(date), startTime: slot.startTime, endTime: slot.endTime, duration: 60, totalPrice: 20000,
    paymentStatus: "paid", paymentMethod: "mercadopago", status: "confirmed", source: "app", checkIn: FieldValue.delete(),
    createdAt: FieldValue.serverTimestamp(), isTestBooking: true,
  }, { merge: true });
  console.log(`Listo: ${ACCOUNTS.length} cuentas, recinto ${TENANT}, cancha ${COURT}, reserva ${BOOKING} (${date.toISOString()}).`);
}

async function deleteWhere(col, field, value) {
  const snap = await db.collection(col).where(field, "==", value).get();
  await Promise.all(snap.docs.map((d) => d.ref.delete()));
  return snap.size;
}

async function clean() {
  const counts = {};
  for (const tid of [TENANT, OTHER_TENANT]) for (const col of ["bookings", "courts", "court_slots", "slot_locks", "tournaments", "tournament_registrations", "academy_classes", "academy_enrollments", "coupons", "payments", "staff", "reviews"]) {
    counts[`${tid}/${col}`] = await deleteWhere(col, "tenantId", tid);
  }
  for (const tid of [TENANT, OTHER_TENANT]) await db.collection("tenants").doc(tid).delete();
  for (const id of ["e2e-equipo-a", "e2e-equipo-b"]) await db.collection("teams").doc(id).delete();
  let removed = 0;
  for (const a of ACCOUNTS) {
    const u = await auth.getUserByEmail(a.email).catch(() => null);
    if (!u) continue;
    counts[`bookings de ${a.key}`] = await deleteWhere("bookings", "userId", u.uid);
    await db.collection("users").doc(u.uid).delete();
    await auth.deleteUser(u.uid);
    removed++;
  }
  console.log("Borrado:", JSON.stringify({ cuentas: removed, ...Object.fromEntries(Object.entries(counts).filter(([, n]) => n)) }));
}

(process.argv.includes("--clean") ? clean() : seed())
  .then(() => process.exit(0))
  .catch((e) => { console.error("ERR", e.message); process.exit(1); });
