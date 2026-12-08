import { expect, test, type Locator, type Page } from "@playwright/test";
import { login, unique } from "./fixtures";

const artistRow = (page: Page, name: string) =>
  page.getByRole("row").filter({ has: page.getByRole("cell", { name, exact: true }) });

const artistCard = (page: Page, name: string) =>
  page.getByRole("heading", { name, level: 2, exact: true });

async function saveNewArtist(page: Page, name: string) {
  await page.getByLabel("Nombre", { exact: true }).fill(name);
  await page.getByLabel("Género", { exact: true }).selectOption("rock");
  await page.getByLabel("Año de debut", { exact: true }).fill("2001");
  await page.getByRole("button", { name: "Guardar", exact: true }).click();
  await expect(artistRow(page, name)).toBeVisible();
}

async function openDeactivation(page: Page, row: Locator) {
  await row.getByRole("button", { name: "Dar de baja", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("heading", { name: "Dar de baja", exact: true })).toBeVisible();
  return dialog;
}

test.beforeEach(async ({ page }) => {
  await login(page, "admin");
  await page.goto("/admin/artists");
});

test("valida el alta y publica la creación y la edición de un artista", async ({ page }) => {
  // El prefijo mantiene al artista en la primera página de ambos listados.
  const name = unique("AAA E2E");
  await page.getByRole("button", { name: "+ Nuevo artista", exact: true }).click();
  // El formulario trae un año por defecto. Lo vaciamos para probar ambos campos obligatorios.
  await page.getByLabel("Año de debut", { exact: true }).fill("");
  await page.getByRole("button", { name: "Guardar", exact: true }).click();
  await expect(page.getByLabel("Nombre", { exact: true }))
    .toHaveAccessibleDescription("El nombre debe tener al menos 2 caracteres");
  await expect(page.getByLabel("Año de debut", { exact: true }))
    .toHaveAccessibleDescription("El año de debut debe ser un número");

  await saveNewArtist(page, name);
  await page.goto("/artists");
  const card = artistCard(page, name);
  await expect(card).toBeVisible();
  await card.click();
  await expect(page).toHaveURL(/\/artists\/[a-f0-9]{24}$/);
  await expect(page.getByRole("heading", { name, level: 1, exact: true })).toBeVisible();
  const detailUrl = page.url();

  await page.goto("/admin/artists");
  const row = artistRow(page, name);
  await row.getByRole("button", { name: "Editar", exact: true }).click();
  await page.getByLabel("Año de debut", { exact: true }).fill("2004");
  await page.getByRole("button", { name: "Guardar", exact: true }).click();
  await expect(row.getByRole("cell", { name: "2004", exact: true })).toBeVisible();

  await page.goto(detailUrl);
  const detail = page.getByRole("article");
  await expect(detail.getByRole("heading", { name, level: 1, exact: true })).toBeVisible();
  await expect(detail.getByText("2004", { exact: true })).toBeVisible();
});

test("cancela la baja, oculta al artista al confirmarla, lo reactiva y luego lo elimina", async ({
  page,
  browser,
  baseURL,
}) => {
  const name = unique("AAA E2E Baja");
  await page.getByRole("button", { name: "+ Nuevo artista", exact: true }).click();
  await saveNewArtist(page, name);
  const row = artistRow(page, name);
  await expect(row.getByRole("button", { name: "Eliminar", exact: true })).toHaveCount(0);

  const publicPage = await browser.newPage({ baseURL });
  try {
    await publicPage.goto("/artists");
    const card = artistCard(publicPage, name);
    await expect(card).toBeVisible();
    await card.click();
    await expect(publicPage).toHaveURL(/\/artists\/[a-f0-9]{24}$/);
    await expect(publicPage.getByRole("heading", { name, level: 1, exact: true })).toBeVisible();
    const detailUrl = publicPage.url();

    const dialog = await openDeactivation(page, row);
    await dialog.getByRole("button", { name: "Cancelar", exact: true }).click();
    await expect(dialog).toBeHidden();
    await expect(row.getByRole("cell", { name: "Activo", exact: true })).toBeVisible();
    await publicPage.goto("/artists");
    await expect(card).toBeVisible();

    await openDeactivation(page, row);
    await dialog.getByRole("button", { name: "Dar de baja", exact: true }).click();
    await expect(row.getByRole("cell", { name: "Inactivo", exact: true })).toBeVisible();

    await publicPage.reload();
    await expect(publicPage.getByRole("main").getByRole("list")).toBeVisible();
    await expect(card).toHaveCount(0);
    await publicPage.goto(detailUrl);
    await expect(publicPage.getByText("Artista no encontrado", { exact: true })).toBeVisible();

    await row.getByRole("button", { name: "Reactivar", exact: true }).click();
    await expect(row.getByRole("cell", { name: "Activo", exact: true })).toBeVisible();
    await publicPage.reload();
    await expect(publicPage.getByRole("heading", { name, level: 1, exact: true })).toBeVisible();
    await publicPage.goto("/artists");
    await expect(card).toBeVisible();

    await openDeactivation(page, row);
    await dialog.getByRole("button", { name: "Dar de baja", exact: true }).click();
    await expect(row.getByRole("cell", { name: "Inactivo", exact: true })).toBeVisible();
    await row.getByRole("button", { name: "Eliminar", exact: true }).click();
    await expect(dialog.getByRole("heading", { name: "Eliminar artista", exact: true })).toBeVisible();
    await dialog.getByRole("button", { name: "Eliminar", exact: true }).click();
    await expect(dialog).toBeHidden();
    await expect(row).toHaveCount(0);
    await expect(page.getByRole("table")).toBeVisible();
  } finally {
    await publicPage.close();
  }
});

test("rechaza la eliminación física de un artista con recitales asociados", async ({ page }) => {
  // Charly está en la primera página y el seed le asigna dos recitales.
  const row = artistRow(page, "Charly García");
  const reactivate = row.getByRole("button", { name: "Reactivar", exact: true });
  await expect(row.getByRole("cell", { name: "Activo", exact: true })).toBeVisible();

  const dialog = await openDeactivation(page, row);
  await dialog.getByRole("button", { name: "Dar de baja", exact: true }).click();
  await expect(row.getByRole("cell", { name: "Inactivo", exact: true })).toBeVisible();
  try {
    await row.getByRole("button", { name: "Eliminar", exact: true }).click();
    await expect(dialog.getByRole("heading", { name: "Eliminar artista", exact: true })).toBeVisible();
    const [response] = await Promise.all([
      page.waitForResponse((response) =>
        response.request().method() === "DELETE" &&
        /\/api\/artists\/[a-f0-9]{24}$/.test(new URL(response.url()).pathname),
      ),
      dialog.getByRole("button", { name: "Eliminar", exact: true }).click(),
    ]);
    expect.soft(response.status()).toBe(409);
    await expect(dialog).toBeHidden();
    await expect.soft(page.getByRole("alert")).toHaveText("El artista tiene 2 eventos asociados");
    await expect(row.getByRole("cell", { name: "Inactivo", exact: true })).toBeVisible();
  } finally {
    if (await reactivate.isVisible()) {
      await reactivate.click();
      await expect(row.getByRole("cell", { name: "Activo", exact: true })).toBeVisible();
    }
  }
});
