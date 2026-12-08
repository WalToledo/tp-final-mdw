import { expect, test } from "@playwright/test";
import { login } from "./fixtures";

test("la cartelera carga y el admin puede iniciar sesión", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText("Tributo a Cerati").first()).toBeVisible();
  await login(page, "admin");
});
