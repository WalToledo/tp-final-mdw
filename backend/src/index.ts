import express from "express";
import { toNodeHandler } from "better-auth/node";
import { env } from "./config/env.js";
import { ensureDbConnection } from "./middlewares/connectDb.js";
import { getAuth } from "./lib/auth.js";
import { errorHandler, notFound } from "./middlewares/errorHandler.js";
import { apiRouter } from "./routes/index.js";
import { docsRouter } from "./routes/docs.routes.js";

const app = express();
// En Vercel, la IP real del cliente llega en X-Forwarded-For (la usa el rate limit del agente).
if (env.isVercel) app.set("trust proxy", true);

// Better Auth va ANTES de express.json(): necesita leer el body crudo del request.
app.all("/api/auth/*splat", async (req, res) => toNodeHandler(await getAuth())(req, res));

app.use(express.json());

// La documentación (Swagger) no usa la base: va antes de exigir la conexión.
app.use("/api", docsRouter);

// /api/health maneja su propia conexión para poder informar errores de base de datos.
// El resto de las rutas exige conexión establecida.
app.use("/api", (req, res, next) => (req.path === "/health" ? next() : ensureDbConnection(req, res, next)));
app.use("/api", apiRouter);

app.use(notFound);
app.use(errorHandler);

// En Vercel la app se exporta y la plataforma la ejecuta como función.
// En local levantamos un servidor HTTP normal.
if (!env.isVercel) {
  app.listen(env.port, () => {
    console.log(`API escuchando en http://localhost:${env.port}/api`);
  });
}

export default app;
