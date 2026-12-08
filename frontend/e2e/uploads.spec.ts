import { expect, test } from "@playwright/test";
import { login, unique } from "./fixtures";

test.use({ trace: "off" });

// PNG de 1×1 px: alcanza para probar la subida real a Vercel Blob sin llenar el store.
const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64",
);

test.beforeEach(async ({ page }) => {
  await login(page, "admin");
  await page.goto("/admin/artists");
  await page.getByRole("button", { name: "+ Nuevo artista", exact: true }).click();
});

test("sube la imagen del artista a Vercel Blob y guarda su URL (OPT-IMG)", async ({ page }) => {
  const name = unique("AAA Imagen");
  await page.getByLabel("Nombre", { exact: true }).fill(name);
  await page.getByLabel("Subir imagen").setInputFiles({ name: "foto.png", mimeType: "image/png", buffer: PNG });

  const urlField = page.getByRole("textbox", { name: /Imagen/ });
  await expect(urlField).toHaveValue(/^https:\/\/.+\.blob\.vercel-storage\.com\/artists\/foto-.+\.png$/, {
    timeout: 20_000,
  });
  const imageUrl = await urlField.inputValue();
  await page.getByRole("button", { name: "Guardar", exact: true }).click();

  const row = page.getByRole("row").filter({ has: page.getByRole("cell", { name, exact: true }) });
  await expect(row.locator("img")).toHaveAttribute("src", imageUrl);
});

test("rechaza un archivo que no es imagen", async ({ page }) => {
  await page.getByLabel("Subir imagen").setInputFiles({
    name: "notas.txt",
    mimeType: "text/plain",
    buffer: Buffer.from("no soy una imagen"),
  });
  await expect(page.getByRole("textbox", { name: /Imagen/ })).toHaveAccessibleDescription(
    "Formato no permitido: subí una imagen JPG, PNG o WEBP",
  );
});

test("el rol user no puede subir imágenes", async ({ browser }) => {
  const page = await browser.newPage();
  await login(page, "user");
  const res = await page.request.post("/api/uploads", {
    multipart: { file: { name: "foto.png", mimeType: "image/png", buffer: PNG } },
  });
  expect(res.status()).toBe(403);
  await page.close();
});

test("sube el póster del recital a Vercel Blob y se ve en la cartelera (OPT-IMG)", async ({ page }) => {
  await page.goto("/admin/events");
  await page.getByRole("button", { name: "+ Nuevo recital", exact: true }).click();

  const name = unique("Recital Póster");
  const date = new Date();
  date.setDate(date.getDate() + 3);
  await page.getByLabel("Nombre", { exact: true }).fill(name);
  await page.getByLabel("Artista", { exact: true }).selectOption({ label: "Gustavo Cerati" });
  await page.getByLabel("Fecha y hora", { exact: true }).fill(`${date.toLocaleDateString("sv-SE")}T21:00`);
  await page.getByLabel("Subir póster").setInputFiles({ name: "poster.png", mimeType: "image/png", buffer: PNG });

  const urlField = page.getByRole("textbox", { name: /Póster/ });
  await expect(urlField).toHaveValue(/^https:\/\/.+\.blob\.vercel-storage\.com\/events\/poster-.+\.png$/, {
    timeout: 20_000,
  });
  const posterUrl = await urlField.inputValue();
  await page.getByRole("button", { name: "Guardar", exact: true }).click();

  const row = page.getByRole("row").filter({ has: page.getByRole("cell", { name, exact: true }) });
  await expect(row.locator("img")).toHaveAttribute("src", posterUrl);

  await page.goto("/");
  await expect(page.getByRole("link", { name: new RegExp(name) }).getByRole("img")).toHaveAttribute("src", posterUrl);
});
