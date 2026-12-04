import express from "express";
import { env } from "./config/env.js";
import { ensureDbConnection } from "./middlewares/connectDb.js";
import { errorHandler, notFound } from "./middlewares/errorHandler.js";
import { apiRouter } from "./routes/index.js";

const app = express();

app.use(express.json());

// TODO (sábado): montar Better Auth en /api/auth/* ANTES de express.json() — ver docs/design.md.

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
