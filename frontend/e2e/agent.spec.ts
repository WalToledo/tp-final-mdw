import { expect, test } from "@playwright/test";

// OPT-LLM: el endpoint del agente (Walter) y el chat /asistente con searchEvents (Francisco).

test("POST /api/agent valida el historial de mensajes", async ({ request }) => {
  const res = await request.post("/api/agent", { data: { messages: [] } });
  expect(res.status()).toBe(400);
  const body = await res.json();
  expect(body.details[0]).toMatchObject({ field: "messages", message: "Mandá al menos un mensaje" });
});

test("el agente responde con artistas reales de la base", async ({ request }) => {
  const res = await request.post("/api/agent", {
    data: { messages: [{ role: "user", content: "¿Qué artistas de rock nacionales hay en la cartelera?" }] },
    timeout: 60_000,
  });
  // Si Gemini está caído o sin cuota, la API responde 503: eso no es una falla de la app.
  test.skip(res.status() === 503, "El proveedor del LLM no está disponible");
  expect(res.status()).toBe(200);
  const { reply } = await res.json();
  // El seed tiene a Charly García como artista de rock nacional.
  expect(reply).toContain("Charly García");
  // El chat muestra texto plano: la respuesta no puede traer Markdown.
  expect(reply).not.toContain("**");
});

test("el chat /asistente responde con recitales reales de la base (searchEvents)", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("navigation").getByRole("link", { name: "Asistente" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Asistente" })).toBeVisible();

  await page.getByLabel("Tu pregunta").fill("¿Cuándo toca Charly García y cuánto sale la entrada?");
  const response = page.waitForResponse((r) => r.url().endsWith("/api/agent"), { timeout: 60_000 });
  await page.getByRole("button", { name: "Enviar" }).click();
  const status = (await response).status();
  test.skip(status === 503, "El proveedor del LLM no está disponible");

  const conversation = page.getByRole("list", { name: "Conversación" });
  await expect(conversation.getByRole("listitem")).toHaveCount(2);
  // El seed tiene dos shows de Charly García: Say No More en el Luna Park y Clics Modernos.
  await expect(conversation.getByRole("listitem").last()).toContainText(/Luna Park|Say No More|Clics Modernos/);
});
