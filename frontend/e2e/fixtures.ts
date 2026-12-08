import { readFileSync } from "node:fs";
import { expect, type Page } from "@playwright/test";
import { e2eSlot } from "./env";

type Account = { email: string; password: string; name: string };

// Credenciales del admin y del user que creó global-setup para esta corrida.
export function credentials(): { admin: Account; user: Account } {
  return JSON.parse(readFileSync(e2eSlot().credentialsFile, "utf8"));
}

// Inicia sesión por la UI y espera a salir de /login.
export async function login(page: Page, role: "admin" | "user") {
  const { email, password } = credentials()[role];
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Contraseña", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Ingresar", exact: true }).click();
  await expect(page).not.toHaveURL(/\/login/);
}

// Nombre único por test, para no depender del orden ni de corridas anteriores.
export const unique = (prefix: string) => `${prefix} ${Date.now().toString(36)}`;
