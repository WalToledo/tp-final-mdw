import { randomBytes } from "node:crypto";
import { expect, test } from "@playwright/test";
import { credentials, login, unique } from "./fixtures";

test.use({ trace: "off" });

test("el admin busca un usuario por email y le cambia el rol con confirmación (OPT-SES)", async ({ page, request }) => {
  // Cuenta nueva creada por la API, en un contexto aparte del navegador del admin.
  const email = `${unique("rol").replace(" ", "-")}@e2e.test`;
  const signUp = await request.post("/api/auth/sign-up/email", {
    data: { name: "Usuario Rol E2E", email, password: `${randomBytes(18).toString("base64url")}Aa1` },
  });
  expect(signUp.ok()).toBe(true);

  await login(page, "admin");
  await page.goto("/admin");
  await page.getByRole("link", { name: /Usuarios/ }).click();
  await expect(page.getByRole("heading", { name: "Usuarios" })).toBeVisible();

  // El admin no puede cambiarse su propio rol.
  await page.getByLabel("Buscar por email").fill(credentials().admin.email);
  await page.getByRole("button", { name: "Buscar" }).click();
  await expect(page.getByLabel(`Rol de ${credentials().admin.email}`)).toBeDisabled();

  await page.getByLabel("Buscar por email").fill(email);
  await page.getByRole("button", { name: "Buscar" }).click();
  const rows = page.getByRole("main").getByRole("row");
  await expect(rows).toHaveCount(2); // encabezado + el usuario buscado
  const roleSelect = page.getByLabel(`Rol de ${email}`);
  await expect(roleSelect).toHaveValue("user");

  // Cancelar no cambia nada.
  await roleSelect.selectOption("admin");
  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText(email);
  await dialog.getByRole("button", { name: "Cancelar" }).click();
  await expect(roleSelect).toHaveValue("user");

  // Confirmar lo persiste: sobrevive a recargar.
  await roleSelect.selectOption("admin");
  await dialog.getByRole("button", { name: "Cambiar rol" }).click();
  await expect(dialog).toBeHidden();
  await page.reload();
  await page.getByLabel("Buscar por email").fill(email);
  await page.getByRole("button", { name: "Buscar" }).click();
  await expect(page.getByLabel(`Rol de ${email}`)).toHaveValue("admin");
});

test("el rol user no puede listar usuarios desde la API del plugin admin", async ({ page }) => {
  await login(page, "user");
  const res = await page.request.get("/api/auth/admin/list-users");
  expect(res.status()).toBe(403);
});

test("el admin ve las sesiones activas de un usuario y las revoca (OPT-SES)", async ({ page, request, playwright }) => {
  // La cuenta nueva queda con una sesión iniciada en `request` (el registro también inicia sesión).
  const email = `${unique("sesion").replace(" ", "-")}@e2e.test`;
  const password = `${randomBytes(18).toString("base64url")}Aa1`;
  expect((await request.post("/api/auth/sign-up/email", { data: { name: "Usuario Sesión E2E", email, password } })).ok()).toBe(true);
  expect((await request.get("/api/me")).status()).toBe(200);

  // Una segunda sesión, en otro contexto, para probar "Revocar todas".
  const other = await playwright.request.newContext({ baseURL: test.info().project.use.baseURL });
  expect((await other.post("/api/auth/sign-in/email", { data: { email, password } })).ok()).toBe(true);

  await login(page, "admin");
  await page.goto("/admin/users");
  await page.getByLabel("Buscar por email").fill(email);
  await page.getByRole("button", { name: "Buscar" }).click();
  await page.getByRole("link", { name: `Sesiones de ${email}` }).click();
  await expect(page).toHaveURL(/\/admin\/users\/[^/]+\/sessions$/);
  await expect(page.getByRole("heading", { name: "Sesiones" })).toBeVisible();
  await expect(page.getByText(email, { exact: true })).toBeVisible();

  const sessionRows = page.getByRole("main").getByRole("row").filter({ has: page.getByRole("button", { name: "Revocar" }) });
  await expect(sessionRows).toHaveCount(2);

  // Revocar una: confirma, la lista baja a una y alguna de las dos sesiones deja de funcionar.
  await sessionRows.first().getByRole("button", { name: "Revocar" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Revocar" }).click();
  await expect(sessionRows).toHaveCount(1);
  const statuses = [(await request.get("/api/me")).status(), (await other.get("/api/me")).status()].sort();
  expect(statuses).toEqual([200, 401]);

  // Revocar todas: no queda ninguna y las dos sesiones dan 401.
  await page.getByRole("button", { name: "Revocar todas" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Revocar" }).click();
  await expect(page.getByText("Este usuario no tiene sesiones activas.")).toBeVisible();
  expect((await request.get("/api/me")).status()).toBe(401);
  expect((await other.get("/api/me")).status()).toBe(401);
  await other.dispose();
});
