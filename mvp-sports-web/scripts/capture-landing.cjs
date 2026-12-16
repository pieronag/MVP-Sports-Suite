// Captura real del ticket del jugador para el hero de la landing (public/landing/app-ticket.webp).
// Usa los datos de prueba de scripts/e2e-seed.cjs: corre ese script antes y "--clean" después.
// Solo para la foto, cambia los nombres "E2E" de la reserva de prueba por nombres de muestra.
// Uso: node scripts/capture-landing.cjs [http://localhost:3001]
const fs = require("fs");
const path = require("path");
const sharp = require("sharp");
const { chromium } = require("@playwright/test");
const { initializeApp, cert } = require("firebase-admin/app");
const { getFirestore } = require("firebase-admin/firestore");

const root = path.resolve(__dirname, "..");
const env = {};
for (const line of fs.readFileSync(path.join(root, ".env.local"), "utf8").split(/\r?\n/)) {
  const m = line.match(/^([A-Z0-9_]+)="?(.*?)"?$/);
  if (m) env[m[1]] = m[2];
}
initializeApp({ credential: cert(require(path.join(root, "firebase-service-account.json"))) });
const db = getFirestore();

const BASE = process.argv[2] || "http://localhost:3001";
const BOOKING = "E2ECHECKINAB12CD";
const OUT = path.join(root, "public", "landing", "app-ticket.webp");

const DEMO_NAMES = [
  [/Recinto E2E[^"]*/g, "Complejo Los Aromos"],
  [/Jugador E2E/g, "Matías Rojas"],
  [/Cancha[^"]*E2E[^"]*/g, "Cancha 1"],
  [/Cancha de prueba/gi, "Cancha 1"],
  [/Recinto de prueba para la suite e2e\. No es real\./g, "Canchas de futbolito y pádel con iluminación LED, camarines y estacionamiento."],
];

function demoize(value) {
  if (typeof value === "string") return DEMO_NAMES.reduce((s, [re, to]) => s.replace(re, to), value);
  return value;
}

async function renameForPhoto(ref) {
  const snap = await ref.get();
  if (!snap.exists) throw new Error(`No existe ${ref.path}: corre primero node scripts/e2e-seed.cjs`);
  const changes = {};
  for (const [k, v] of Object.entries(snap.data())) {
    const nv = demoize(v);
    if (nv !== v) changes[k] = nv;
  }
  if (Object.keys(changes).length) await ref.update(changes);
}

async function main() {
  const bookingRef = db.collection("bookings").doc(BOOKING);
  const booking = (await bookingRef.get()).data();
  if (!booking) throw new Error("Falta la reserva de prueba: corre node scripts/e2e-seed.cjs");
  await renameForPhoto(bookingRef);
  if (booking.tenantId) await renameForPhoto(db.collection("tenants").doc(booking.tenantId));
  if (booking.tenantId && booking.courtId) await renameForPhoto(db.collection("courts").doc(booking.courtId));

  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  await page.goto(`${BASE}/login`);
  await page.waitForLoadState("networkidle");
  await page.locator("#email").fill(env.E2E_PLAYER_EMAIL);
  await page.locator("#password").fill(env.E2E_PLAYER_PASSWORD);
  await page.locator('button[type="submit"]').click();
  await page.waitForURL(/\/player/, { timeout: 30000 });
  // Solo pantallas con datos de prueba: el recinto de prueba, las reservas del jugador de prueba y su ticket
  const shots = [
    { name: "app-recinto.webp", url: `/player/clubes/${booking.tenantId}`, ready: "main" },
    { name: "app-reservas.webp", url: "/player/reservas", ready: "main" },
    { name: "app-ticket.webp", url: `/player/ticket?bookingId=${BOOKING}`, ready: "div.bg-white.p-4 > svg" },
  ];
  for (const s of shots) {
    await page.goto(`${BASE}${s.url}`);
    await page.locator(s.ready).first().waitFor({ timeout: 30000 });
    await page.waitForLoadState("networkidle").catch(() => {});
    await page.waitForTimeout(2500); // datos y animaciones de entrada
    await clean(page);
    const png = await page.screenshot();
    // Resolución completa (1170px = 390 @3x) y sin pérdida: el texto de la UI debe verse nítido en pantallas retina
    await sharp(png).webp({ lossless: true }).toFile(path.join(path.dirname(OUT), s.name));
    console.log("Captura lista:", s.name);
  }
  await browser.close();
}

// Solo para la foto: sin el ícono de desarrollo de Next y con un código de reserva de muestra
function clean(page) {
  return page.evaluate((id) => {
    document.querySelectorAll("nextjs-portal").forEach((n) => n.remove());
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const n = walker.currentNode;
      if (n.nodeValue.includes(id)) n.nodeValue = n.nodeValue.replace(id, "MVP27K9Q4AB12CD");
    }
  }, BOOKING);
}

main().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
