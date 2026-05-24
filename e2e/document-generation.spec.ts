import { test, expect } from "@playwright/test";

const hasSupabase =
  !!process.env.NEXT_PUBLIC_SUPABASE_URL &&
  !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
  !!process.env.E2E_USER_EMAIL &&
  !!process.env.E2E_USER_PASSWORD;

/**
 * Flux E2E complet (nécessite Supabase + seed SQL + utilisateur admin).
 * Sans .env.e2e : les tests Supabase sont ignorés, les tests UI publics passent.
 */
test.describe("Flux documents — UI publique", () => {
  test("page d'accueil charge", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveTitle(/CCME/i);
  });

  test("page login admin affiche le formulaire", async ({ page }) => {
    await page.goto("/admin/login");
    await expect(page.getByLabel(/email/i)).toBeVisible();
    await expect(page.getByLabel(/mot de passe/i)).toBeVisible();
  });
});

test.describe("Flux documents — admin + API", () => {
  test.skip(!hasSupabase, "Définir E2E_USER_EMAIL, E2E_USER_PASSWORD et Supabase dans .env.local");

  test("connexion admin → templates → génération API → téléchargement", async ({
    page,
    request,
  }) => {
    const email = process.env.E2E_USER_EMAIL!;
    const password = process.env.E2E_USER_PASSWORD!;

    await page.goto("/admin/login");
    await page.getByLabel(/email/i).fill(email);
    await page.getByLabel(/mot de passe/i).fill(password);
    await page.getByRole("button", { name: /se connecter/i }).click();

    await page.waitForURL(/\/admin\/(dashboard|templates)/, { timeout: 15_000 });

    await page.goto("/admin/templates");
    await expect(page.getByRole("heading", { name: /gestion des modèles/i })).toBeVisible();

    const generateBtn = page.getByRole("button", { name: /générer test/i }).first();
    await expect(generateBtn).toBeVisible({ timeout: 10_000 });

    // Token depuis la session navigateur via Supabase (cookies)
    const cookies = await page.context().cookies();
    const cookieHeader = cookies.map((c) => `${c.name}=${c.value}`).join("; ");

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

    const authRes = await request.post(
      `${supabaseUrl}/auth/v1/token?grant_type=password`,
      {
        headers: { apikey: anonKey, "Content-Type": "application/json" },
        data: { email, password },
      }
    );
    expect(authRes.ok()).toBeTruthy();
    const authJson = await authRes.json();
    const token = authJson.access_token as string;

    const listRes = await request.get(
      `${supabaseUrl}/rest/v1/document_templates_list?select=id,slug&limit=1`,
      {
        headers: {
          apikey: anonKey,
          Authorization: `Bearer ${token}`,
        },
      }
    );
    expect(listRes.ok()).toBeTruthy();
    const templates = await listRes.json();
    expect(templates.length).toBeGreaterThan(0);
    const templateId = templates[0].id as string;

    const genRes = await request.post("/api/documents/generate", {
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        Cookie: cookieHeader,
      },
      data: {
        templateId,
        variables: {
          denomination_sociale: "E2E TEST SARL",
          siege_social: "Tanger, Maroc",
          capital_social: "100 000 MAD",
        },
        dossierRef: `E2E-${Date.now()}`,
        legalForm: "SARL",
      },
    });

    expect(genRes.status()).toBe(200);
    const genJson = await genRes.json();
    expect(genJson.ok).toBe(true);
    expect(genJson.generatedDocumentId).toBeTruthy();

    const downloadRes = await request.get(
      `/api/documents/download?id=${genJson.generatedDocumentId}`,
      {
        headers: { Authorization: `Bearer ${token}`, Cookie: cookieHeader },
      }
    );
    expect(downloadRes.status()).toBe(200);
    const contentType = downloadRes.headers()["content-type"] ?? "";
    expect(contentType).toMatch(/wordprocessingml|octet-stream|msword/i);
    const body = await downloadRes.body();
    expect(body.byteLength).toBeGreaterThan(0);
  });
});
