import { Router } from "express";
import mongoose from "mongoose";
import { connectDB } from "../config/db.js";

// Router raíz de la API. Cada recurso se monta acá:
//   apiRouter.use("/artists", artistsRouter);   // integrante A
//   apiRouter.use("/events", eventsRouter);     // integrante B
export const apiRouter = Router();

// Chequeo de salud: confirma que la API responde y que la conexión a Atlas funciona.
// Útil para verificar cada deploy: GET /api/health.
apiRouter.get("/health", async (_req, res) => {
  try {
    await connectDB();
    res.json({ status: "ok", db: "connected", readyState: mongoose.connection.readyState });
  } catch (error) {
    res.status(503).json({
      status: "error",
      db: "disconnected",
      message: error instanceof Error ? error.message : "No se pudo conectar a la base de datos",
    });
  }
});
