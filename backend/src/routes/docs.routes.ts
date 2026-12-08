import { Router } from "express";
import { swaggerSpec } from "../docs/swagger.js";

// Swagger UI desde CDN en vez de swagger-ui-express: en Vercel, los archivos estáticos que
// sirve ese paquete desde node_modules no siempre entran en el bundle de la función.
const html = `<!doctype html>
<html lang="es">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Recitales API — Swagger</title>
    <link rel="stylesheet" href="https://unpkg.com/swagger-ui-dist@5/swagger-ui.css" />
  </head>
  <body>
    <div id="swagger-ui"></div>
    <script src="https://unpkg.com/swagger-ui-dist@5/swagger-ui-bundle.js" crossorigin></script>
    <script>
      window.ui = SwaggerUIBundle({ url: "/api/docs.json", dom_id: "#swagger-ui" });
    </script>
  </body>
</html>`;

export const docsRouter = Router();

docsRouter.get("/docs.json", (_req, res) => {
  res.json(swaggerSpec);
});

docsRouter.get("/docs", (_req, res) => {
  res.type("html").send(html);
});
