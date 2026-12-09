import { randomBytes } from "node:crypto";
import { expect, test } from "@playwright/test";
import { credentials, login, unique } from "./fixtures";

test.use({ trace: "off" });

test("el registro crea una sesión con el rol user", async ({ page }) => {
  const email = `${unique("registro").replace(" ", "-")}@e2e.test`;
  // El sufijo garantiza las reglas de contraseña (mayúscula, minúscula y número).
  const password = `${randomBytes(18).toString("base64url")}Aa1`;
  await page.goto("/register");

  const main = page.getByRole("main");
  await expect(main.getByRole("heading", { name: "Crear cuenta" })).toBeVisible();
  const nameField = main.getByLabel("Nombre", { exact: true });
  await expect(nameField).toBeVisible();
  await nameField.fill("Usuario nuevo E2E");
  await main.getByLabel("Email", { exact: true }).fill(email);
  await main.getByLabel("Contraseña", { exact: true }).fill(password);
  await main.getByRole("button", { name: "Crear cuenta", exact: true }).click();

  await expect(page.getByRole("button", { name: "Cerrar sesión" })).toBeVisible();
  const me = await page.request.get("/api/me");
  expect(me.status()).toBe(200);
  const { user } = await me.json();
  expect(user.role).toBe("user");
  expect(user.email === email, "La sesión corresponde a la cuenta recién creada").toBe(true);
});

test("el registro exige una contraseña con mayúscula, minúscula y número", async ({ page, request }) => {
  await page.goto("/register");
  const main = page.getByRole("main");
  await main.getByLabel("Nombre", { exact: true }).fill("Usuario débil E2E");
  await main.getByLabel("Email", { exact: true }).fill(`${unique("debil").replace(" ", "-")}@e2e.test`);
  const field = main.getByLabel("Contraseña", { exact: true });
  await field.fill("solominusculas1");
  await main.getByRole("button", { name: "Crear cuenta", exact: true }).click();
  await expect(main.getByText("La contraseña debe tener al menos una mayúscula", { exact: true })).toBeVisible();

  // El botón del ojo muestra y oculta lo que se escribió.
  await expect(field).toHaveAttribute("type", "password");
  await main.getByRole("button", { name: "Mostrar contraseña" }).click();
  await expect(field).toHaveAttribute("type", "text");
  await main.getByRole("button", { name: "Ocultar contraseña" }).click();
  await expect(field).toHaveAttribute("type", "password");

  // El backend aplica la misma regla aunque se saltee el formulario.
  const res = await request.post("/api/auth/sign-up/email", {
    data: { name: "Usuario débil E2E", email: `${unique("debil-api").replace(" ", "-")}@e2e.test`, password: "SinNumeros" },
  });
  expect(res.status()).toBe(400);
  expect((await res.json()).message).toBe("La contraseña debe tener al menos un número");
});

test("el inicio de sesión con campos vacíos muestra los errores de ambos campos", async ({ page }) => {
  await page.goto("/login");
  await page.getByRole("button", { name: "Ingresar", exact: true }).click();

  await expect(page.getByText("Ingresá tu email", { exact: true })).toBeVisible();
  await expect(page.getByText("Ingresá tu contraseña", { exact: true })).toBeVisible();
});

test("el inicio de sesión con contraseña incorrecta muestra el error de credenciales", async ({ page }) => {
  const { email } = credentials().user;
  const wrongPassword = `${randomBytes(18).toString("base64url")}!`;
  await page.goto("/login");
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel("Contraseña", { exact: true }).fill(wrongPassword);
  await page.getByRole("button", { name: "Ingresar", exact: true }).click();

  await expect(page.getByRole("alert")).toHaveText("Email o contraseña incorrectos");
  await expect(page).toHaveURL(/\/login$/);
});

const adminPages = [
  { path: "/admin", role: "heading", name: "Administración" },
  { path: "/admin/artists", role: "button", name: /Nuevo artista/i },
] as const;

for (const { path, role, name } of adminPages) {
  test(`el rol user no accede a ${path} (RQ-FE-7)`, async ({ page }) => {
    await login(page, "user");
    await page.goto(path);

    const main = page.getByRole("main");
    const noAccess = main.getByRole("heading", { name: "Sin acceso al backstage" });
    await expect(main.getByRole(role, { name })).toBeHidden();
    await expect.poll(async () => {
      const currentPath = new URL(page.url()).pathname;
      return !/^\/admin(?:\/|$)/.test(currentPath) || await noAccess.isVisible();
    }, { message: "Se espera una redirección fuera del panel o el aviso Sin acceso al backstage" }).toBe(true);
  });
}

test("POST /api/artists devuelve 403 para el rol user (RQ-BE-5)", async ({ page }) => {
  await login(page, "user");
  const response = await page.request.post("/api/artists", {
    data: { name: unique("Artista E2E"), genre: "rock", debutYear: 2000, international: false },
  });
  expect(response.status()).toBe(403);
});

test("sin sesión, /admin redirige a /login (RQ-FE-7)", async ({ page }) => {
  await page.goto("/admin");

  await expect(page).toHaveURL(/\/login(?:[?#]|$)/);
  await expect(page.getByRole("main").getByRole("heading", { name: "Ingresar" })).toBeVisible();
});

test("cerrar sesión vuelve a la cartelera y elimina la sesión (RQ-FE-3)", async ({ page }) => {
  await login(page, "user");
  await page.goto("/artists");
  await page.getByRole("button", { name: "Cerrar sesión" }).click();

  await expect(page).toHaveURL("/");
  await expect(page.getByRole("navigation").getByRole("link", { name: "Ingresar" })).toBeVisible();
  const me = await page.request.get("/api/me");
  expect(me.status()).toBe(401);
});

test("login y registro ofrecen ingresar con Google y el error del flujo se muestra (OPT-GOO)", async ({ page }) => {
  await page.goto("/register");
  await expect(page.getByRole("button", { name: "Ingresar con Google" })).toBeVisible();

  // Better Auth vuelve a errorCallbackURL con ?error=<código> si Google rechaza el ingreso.
  await page.goto("/login?error=access_denied");
  await expect(page.getByRole("alert")).toContainText("No se pudo ingresar con Google");

  // Si el email ya tiene cuenta con contraseña, Better Auth no la vincula sola (account_not_linked).
  await page.goto("/login?error=account_not_linked");
  await expect(page.getByRole("alert")).toHaveText("Este email ya está registrado con contraseña. Ingresá con tu email y contraseña.");

  // El botón arranca el flujo OAuth y redirige a Google (interceptado: no se sale a internet).
  await page.route("https://accounts.google.com/**", (route) => route.fulfill({ body: "google" }));
  await page.getByRole("button", { name: "Ingresar con Google" }).click();
  await expect(page).toHaveURL(/^https:\/\/accounts\.google\.com\/.*redirect_uri=.*%2Fapi%2Fauth%2Fcallback%2Fgoogle/);
});
