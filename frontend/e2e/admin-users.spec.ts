import { randomBytes } from "node:crypto";
import { expect, test } from "@playwright/test";
import { credentials, login, unique } from "./fixtures";

test.use({ trace: "off" });

test("el admin busca un usuario por email y le cambia el rol con confirmación (OPT-SES)", async ({ page, request }) => {
  // Cuenta nueva creada por la API, en un contexto aparte del navegador del admin.
  const email = `${unique("rol").replace(" ", "-")}@e2e.test`;
  const signUp = await request.post("/api/auth/sign-up/email", {
    data: { name: "Usuario Rol E2E", email, password: randomBytes(18).toString("base64url") },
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
