import { test, expect, type Page } from "@playwright/test";
import { env, admin, exists } from "./helpers";

// Garantía de 60 días: el dueño la pide desde Pagos y Planes y el mes siguiente queda sin cobro.
// Usa el recinto de prueba del script de datos de prueba (prueba gratis terminada hace 5 días).
const TENANT = "e2e-recinto-prueba";

async function login(page: Page, email: string, password: string) {
  await page.goto("/login");
  await page.waitForLoadState("networkidle");
  await page.locator("#email").fill(email);
  await page.locator("#password").fill(password);
  await page.locator('button[type="submit"]').click();
  await expect(page).toHaveURL(/\/dashboard/, { timeout: 30_000 });
}

test("el dueño pide la garantía una vez y el mes siguiente no se cobra", async ({ page, isMobile }) => {
  test.skip(isMobile && !process.env.E2E_MOBILE_ALL, "Escribe en la base: basta una vez");
  test.skip(!(await exists(env.E2E_OWNER_EMAIL)), "Sin dueño de prueba (script de datos de prueba)");
  test.setTimeout(120_000);
  const ref = admin().firestore().collection("tenants").doc(TENANT);
  test.skip(!!(await ref.get()).data()?.guaranteeClaimedAt, "La garantía ya se usó: vuelve a correr el script de datos de prueba");

  await login(page, env.E2E_OWNER_EMAIL, env.E2E_OWNER_PASSWORD);
  await page.goto("/dashboard/billing-subscription");
  await page.getByRole("button", { name: "Pedir la garantía" }).click({ timeout: 30_000 });
  await page.getByLabel(/qué no funcionó/i).fill("Prueba automática");
  await page.getByRole("button", { name: /confirmar: no pagar/i }).click();
  await expect(page.getByText(/no pagas la cuota de/i).first()).toBeVisible({ timeout: 20_000 });

  const t = (await ref.get()).data()!;
  expect(t.guaranteeClaimedAt).toBeTruthy();
  expect(t.guaranteeWaiverMonth).toMatch(/^\d{4}-\d{2}$/);
  await expect(page.getByRole("button", { name: "Pedir la garantía" })).toHaveCount(0);
});
