import { expect, test, type Locator, type Page } from "@playwright/test";
import { login, unique } from "./fixtures";

const eventRow = (page: Page, name: string) =>
  page.getByRole("row").filter({ has: page.getByRole("cell", { name, exact: true }) });

const eventCard = (page: Page, name: string) =>
  page.getByRole("heading", { name, level: 2, exact: true });

const artist = "Gustavo Cerati";
const price = 12500;
const formattedPrice = new Intl.NumberFormat("es-AR", {
  style: "currency",
  currency: "ARS",
  maximumFractionDigits: 0,
}).format(price);

function futureDate() {
  const date = new Date();
  date.setDate(date.getDate() + 14);
  // El control datetime-local espera una fecha sin zona horaria.
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}T21:00`;
}

async function fillNewEvent(page: Page, name: string, date: string, ticketPrice: number) {
  await page.getByRole("button", { name: "+ Nuevo recital", exact: true }).click();
  await page.getByLabel("Nombre", { exact: true }).fill(name);
  await page.getByLabel("Artista", { exact: true }).selectOption({ label: artist });
  await page.getByLabel("Fecha y hora", { exact: true }).fill(date);
  await page.getByLabel("Precio de la entrada ($)", { exact: true }).fill(String(ticketPrice));
  await page.getByRole("button", { name: "Guardar", exact: true }).click();
}

async function openDeactivation(page: Page, row: Locator) {
  await row.getByRole("button", { name: "Dar de baja", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("heading", { name: "Dar de baja", exact: true })).toBeVisible();
  return dialog;
}

test.beforeEach(async ({ page }) => {
  await login(page, "admin");
  await page.goto("/admin/events");
});

test("publica un recital nuevo y muestra su edición en el detalle público", async ({ page }) => {
  const name = unique("Recital E2E");
  await fillNewEvent(page, name, futureDate(), price);
  const row = eventRow(page, name);
  await expect(row.getByRole("cell", { name: artist, exact: true })).toBeVisible();
  await expect(row.getByRole("cell", { name: formattedPrice, exact: true })).toBeVisible();

  await page.goto("/");
  const card = eventCard(page, name);
  await expect(card).toBeVisible();
  await card.click();
  await expect(page).toHaveURL(/\/events\/[a-f0-9]{24}$/);
  await expect(page.getByRole("heading", { name, level: 1, exact: true })).toBeVisible();
  const detailUrl = page.url();

  await page.goto("/admin/events");
  await row.getByRole("button", { name: "Editar", exact: true }).click();
  const editedName = `${name} reprogramado`;
  await page.getByLabel("Nombre", { exact: true }).fill(editedName);
  await page.getByRole("button", { name: "Guardar", exact: true }).click();
  await expect(eventRow(page, editedName)).toBeVisible();

  await page.goto(detailUrl);
  await expect(page.getByRole("heading", { name: editedName, level: 1, exact: true })).toBeVisible();
});

test("rechaza el alta con fecha pasada y precio negativo", async ({ page }) => {
  const name = unique("Recital E2E inválido");
  await fillNewEvent(page, name, "2000-01-01T21:00", -1);
  await expect(page.getByLabel("Fecha y hora", { exact: true }))
    .toHaveAccessibleDescription("La fecha del evento debe ser futura");
  await expect(page.getByLabel("Precio de la entrada ($)", { exact: true }))
    .toHaveAccessibleDescription("El precio de la entrada no puede ser negativo");
  await expect(page.getByRole("table")).toBeVisible();
  await expect(eventRow(page, name)).toHaveCount(0);
});

test("cancela la baja, retira el recital de cartelera al confirmarla, lo reactiva y luego lo elimina", async ({
  page,
}) => {
  const name = unique("Recital E2E Baja");
  await fillNewEvent(page, name, futureDate(), price);
  const row = eventRow(page, name);
  await expect(row.getByRole("cell", { name: "Activo", exact: true })).toBeVisible();
  await expect(row.getByRole("button", { name: "Eliminar", exact: true })).toHaveCount(0);

  const dialog = await openDeactivation(page, row);
  await dialog.getByRole("button", { name: "Cancelar", exact: true }).click();
  await expect(dialog).toBeHidden();
  await expect(row.getByRole("cell", { name: "Activo", exact: true })).toBeVisible();
  await page.goto("/");
  const card = eventCard(page, name);
  await expect(card).toBeVisible();

  await page.goto("/admin/events");
  await openDeactivation(page, row);
  await dialog.getByRole("button", { name: "Dar de baja", exact: true }).click();
  await expect(row.getByRole("cell", { name: "Inactivo", exact: true })).toBeVisible();
  await page.goto("/");
  const main = page.getByRole("main");
  await expect(main.getByRole("list").or(main.getByText("Sin fechas", { exact: true }))).toBeVisible();
  await expect(card).toHaveCount(0);

  await page.goto("/admin/events");
  await row.getByRole("button", { name: "Reactivar", exact: true }).click();
  await expect(row.getByRole("cell", { name: "Activo", exact: true })).toBeVisible();
  await page.goto("/");
  await expect(card).toBeVisible();

  await page.goto("/admin/events");
  await openDeactivation(page, row);
  await dialog.getByRole("button", { name: "Dar de baja", exact: true }).click();
  await expect(row.getByRole("cell", { name: "Inactivo", exact: true })).toBeVisible();
  await row.getByRole("button", { name: "Eliminar", exact: true }).click();
  await expect(dialog.getByRole("heading", { name: "Eliminar recital", exact: true })).toBeVisible();
  await dialog.getByRole("button", { name: "Eliminar", exact: true }).click();
  await expect(dialog).toBeHidden();
  await expect(row).toHaveCount(0);
  await expect(page.getByRole("table")).toBeVisible();
});
