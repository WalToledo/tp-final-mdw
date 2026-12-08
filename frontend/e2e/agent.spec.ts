import { expect, test } from "@playwright/test";

// OPT-LLM: el endpoint del agente. La interfaz de chat es de Francisco (PR-28).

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
});
