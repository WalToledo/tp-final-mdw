import { expect, test } from "@playwright/test";

const ceratiEvent = "Tributo a Cerati — Sinfónico en el Teatro Colón";
const charlyEvent = "Charly García — Say No More en el Luna Park";

test.use({ timezoneId: "America/Argentina/Buenos_Aires" });

test("la cartelera muestra los recitales y abre el detalle con su artista", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2027-03-01T15:00:00Z"));
  await page.goto("/");

  const main = page.getByRole("main");
  await expect(main.getByRole("heading", { name: /la cartelera de la ciudad/i })).toBeVisible();
  // 11 recitales del seed, 10 por página.
  const pagination = main.getByRole("navigation", { name: "Paginación" });
  await expect(main.getByRole("listitem")).toHaveCount(10);
  await expect(pagination.getByText(/^Página 1 de 2$/)).toBeVisible();
  await expect(main.getByText("Agotado", { exact: true })).toHaveCount(2);
  await expect(main.getByRole("heading", { name: charlyEvent })).toBeVisible();

  await pagination.getByRole("button", { name: /Siguiente/i }).click();
  await expect(main.getByRole("listitem")).toHaveCount(1);
  await expect(main.getByRole("heading", { name: /Clics Modernos aniversario/ })).toBeVisible();
  await pagination.getByRole("button", { name: /Anterior/i }).click();

  await main.getByRole("link", { name: /Tributo a Cerati/ }).click();
  await expect(page).toHaveURL(/\/events\/[a-f0-9]{24}$/i);

  const detail = main.getByRole("article");
  await expect(detail.getByRole("heading", { level: 1, name: ceratiEvent })).toBeVisible();
  await expect(detail.getByText(/20 mar 2027.*(?:21:00|9:00\s*p\.\s*m\.)/i)).toBeVisible();
  await expect(detail.getByText("Entrada", { exact: true })).toBeVisible();
  await expect(detail.getByText(/\$\s*45\.000/)).toBeVisible();
  await expect(detail.getByText("Disponible", { exact: true })).toBeVisible();
  const artist = detail.getByRole("link", { name: /Gustavo Cerati/ });
  await expect(artist).toBeVisible();
  await expect(artist).toHaveAttribute("href", /^\/artists\/[a-f0-9]{24}$/i);
});

test("el line-up pagina seis artistas y permite avanzar y volver", async ({ page }) => {
  await page.goto("/artists");

  const main = page.getByRole("main");
  await expect(main.getByRole("heading", { level: 1, name: "Artistas" })).toBeVisible();
  const artists = main.getByRole("list").getByRole("heading", { level: 2 });
  const pagination = main.getByRole("navigation", { name: "Paginación" });
  const previous = pagination.getByRole("button", { name: /Anterior/i });
  const next = pagination.getByRole("button", { name: /Siguiente/i });

  // Otros specs pueden sumar artistas a la base de la corrida: se verifica la paginación, no nombres fijos.
  await expect(pagination.getByText(/^Página 1 de \d+$/)).toBeVisible();
  await expect(artists).toHaveCount(6);
  const firstPage = await artists.allTextContents();
  await expect(previous).toBeDisabled();

  await next.click();
  await expect(pagination.getByText(/^Página 2 de \d+$/)).toBeVisible();
  await expect(artists.first()).not.toHaveText(firstPage[0]);
  const secondPage = await artists.allTextContents();
  expect(secondPage.length).toBeGreaterThan(0);
  expect(secondPage.some((name) => firstPage.includes(name))).toBe(false);

  await previous.click();
  await expect(pagination.getByText(/^Página 1 de \d+$/)).toBeVisible();
  await expect(artists).toHaveText(firstPage);
});

test("el detalle de un artista muestra sus próximos shows", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2027-03-01T15:00:00Z"));
  await page.goto("/artists");

  const main = page.getByRole("main");
  await main.getByRole("link", { name: /Charly García/ }).click();
  await expect(page).toHaveURL(/\/artists\/[a-f0-9]{24}$/i);
  await expect(main.getByRole("heading", { level: 1, name: "Charly García" })).toBeVisible();
  await expect(main.getByRole("heading", { name: "Próximos shows" })).toBeVisible();

  const shows = main.getByRole("list").getByRole("link");
  await expect(shows).toHaveCount(2);
  await expect(main.getByRole("link", { name: /Say No More en el Luna Park/ })).toBeVisible();
  await expect(main.getByRole("link", { name: /Clics Modernos aniversario/ })).toBeVisible();
});

test("una ruta desconocida muestra la página 404", async ({ page }) => {
  await page.goto("/un-show-que-no-existe");

  const main = page.getByRole("main");
  await expect(main.getByText("404", { exact: true })).toBeVisible();
  await expect(main.getByRole("heading", { name: "Este show no existe" })).toBeVisible();
  await expect(main.getByRole("link", { name: "Volver a la cartelera" })).toHaveAttribute("href", "/");
});

test("/api/docs.json sirve una especificación Swagger 2.0", async ({ page }) => {
  const response = await page.request.get("/api/docs.json");
  expect(response.ok()).toBe(true);
  const spec = await response.json();
  expect(spec).toHaveProperty("swagger", "2.0");
  for (const path of ["/artists", "/artists/{id}", "/events", "/events/{id}", "/events/{id}/deactivate", "/events/{id}/activate"]) {
    expect(spec.paths).toHaveProperty([path]);
  }
});
