// Sincroniza los planes guardados (settings/global) y los permisos copiados en cada recinto con la oferta v3.
// Uso: node scripts/sync-plans-v3.cjs            -> solo muestra lo que cambiaría
//      node scripts/sync-plans-v3.cjs --apply    -> escribe en Firestore
const { initializeApp, cert } = require("firebase-admin/app");
const { getFirestore } = require("firebase-admin/firestore");
const sa = require("../firebase-service-account.json");

const APPLY = process.argv.includes("--apply");

// Oferta v3 (founder/offer.md). Debe coincidir con components/landing/plans.ts
const PLANS = [
  { id: "basic", name: "Básico", price: 24990, commission: 0, priorityScore: 30, features: { staff: false, tournaments: false, academy: false } },
  { id: "pro", name: "Pro", price: 34990, commission: 0, priorityScore: 60, features: { analytics: true, marketing: true, topPosition: true, staff: true, tournaments: false, academy: false } },
  { id: "elite", name: "Club", price: 54990, commission: 0, priorityScore: 100, features: { analytics: true, marketing: true, topPosition: true, multiRecinto: true, support: true, staff: true, tournaments: true, academy: true } },
];

initializeApp({ credential: cert(sa) });
const db = getFirestore();

(async () => {
  const ref = db.collection("settings").doc("global");
  const before = (await ref.get()).data() || {};
  console.log("plans actuales:", JSON.stringify((before.plans || []).map((p) => ({ id: p.id, name: p.name, price: p.price, commission: p.commission }))));

  const tenants = await db.collection("tenants").get();
  const tenantUpdates = [];
  for (const d of tenants.docs) {
    const t = d.data();
    const plan = PLANS.find((p) => p.id === (t.planId || ""));
    if (!plan) continue;
    tenantUpdates.push({ id: d.id, name: t.name, planId: plan.id, features: plan.features, commission: 0 });
  }
  console.log("recintos a sincronizar:", tenantUpdates.length, JSON.stringify(tenantUpdates.map((t) => ({ id: t.id, name: t.name, planId: t.planId }))));

  if (!APPLY) { console.log("Simulación: no se escribió nada. Use --apply para guardar."); process.exit(0); }

  await ref.set({ ...before, plans: PLANS, commissionRate: 0 }, { merge: true });
  for (const t of tenantUpdates) {
    await db.collection("tenants").doc(t.id).update({ features: t.features, commission: 0 });
  }
  const after = (await ref.get()).data() || {};
  console.log("plans guardados:", after.plans.map((p) => `${p.id}=${p.name} $${p.price} com=${p.commission} feat=${Object.keys(p.features).join(",") || "-"}`).join(" | "));
  console.log("recintos actualizados:", tenantUpdates.length);
  process.exit(0);
})().catch((e) => { console.error("ERR", e.message); process.exit(1); });
