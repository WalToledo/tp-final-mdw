import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { generateText, isStepCount, tool } from "ai";
import { type NextFunction, type Request, type Response, Router } from "express";
import mongoose from "mongoose";
import { z } from "zod";
import { env } from "../config/env.js";
import { Artist } from "../models/artist.model.js";
import { Event } from "../models/event.model.js";
import { GENRES } from "../schemas/artist.schema.js";
import { HttpError } from "../utils/httpError.js";

// OPT-LLM: agente de la cartelera. Responde con datos reales de Mongo a través de herramientas;
// sin streaming y con pocos pasos para entrar en el límite de duración de Vercel (design.md §11.6).
// Alias del Flash-Lite vigente: cuota gratuita de Google AI Studio y respuestas en ~1-2 s.
const MODEL_ID = "gemini-flash-lite-latest";

const SYSTEM = `Sos el asistente de "Recitales", una cartelera de recitales en Argentina.
Respondé siempre en español rioplatense, breve y claro.
Hablá solo de la cartelera: artistas y sus recitales (fechas, precios de las entradas y si están agotadas). Si te preguntan otra cosa, decí amablemente que solo podés ayudar con eso.
En los datos, debutYear es el año en que el artista empezó su carrera e international indica si es extranjero.
Usá las herramientas para obtener los datos y no inventes artistas, fechas ni precios: si una herramienta no devuelve resultados, decilo.
El chat muestra texto plano: no uses Markdown (nada de asteriscos, numerales ni negritas). Para listas, empezá cada renglón con un guion.`;

// El chat muestra texto plano: si el modelo igual manda Markdown, se limpia para que no aparezcan asteriscos.
export const toPlainText = (text: string) =>
  text
    .replace(/\*\*(.+?)\*\*|__(.+?)__/g, "$1$2")
    .replace(/^(\s*)[*•]\s+/gm, "$1- ")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/(^|[^*\w])\*(\S[^*\n]*?)\*(?!\w)/g, "$1$2");

const bodySchema = z.object({
  messages: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().trim().min(1, "El mensaje no puede estar vacío").max(2000, "Máximo 2000 caracteres por mensaje"),
      }),
    )
    .min(1, "Mandá al menos un mensaje")
    .max(20, "Máximo 20 mensajes por conversación"),
});

const escapeRegex = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Herramientas de Walter (artists); searchEvents es de Francisco (events).
// Mismo criterio que la vista pública: solo registros activos.
export const artistTools = {
  searchArtists: tool({
    description: "Busca artistas activos de la cartelera por nombre (parcial), género o si son internacionales.",
    inputSchema: z.object({
      name: z.string().optional().describe("Parte del nombre del artista"),
      genre: z.enum(GENRES).optional().describe("Género musical"),
      international: z.boolean().optional().describe("true: solo internacionales; false: solo nacionales"),
    }),
    execute: async ({ name, genre, international }) => {
      const filter: Record<string, unknown> = { active: true };
      if (name) filter.name = { $regex: escapeRegex(name), $options: "i" };
      if (genre) filter.genre = genre;
      if (international !== undefined) filter.international = international;
      const artists = await Artist.find(filter).sort({ name: 1 }).limit(20).lean();
      return artists.map(({ _id, name, genre, debutYear, international }) => ({
        id: String(_id),
        name,
        genre,
        debutYear,
        international,
      }));
    },
  }),
  getArtistDetail: tool({
    description: "Devuelve el detalle de un artista activo por su id (el que devuelve searchArtists).",
    inputSchema: z.object({ id: z.string().describe("Id del artista") }),
    execute: async ({ id }) => {
      if (!mongoose.isValidObjectId(id)) return { error: "Id inválido" };
      const artist = await Artist.findOne({ _id: id, active: true }).lean();
      if (!artist) return { error: "No existe un artista activo con ese id" };
      const { _id, name, genre, debutYear, international } = artist;
      return { id: String(_id), name, genre, debutYear, international, profileUrl: `/artists/${String(_id)}` };
    },
  }),
};

// Herramienta de Francisco (events): recitales activos y futuros, con filtros combinables.
export const eventTools = {
  searchEvents: tool({
    description:
      "Busca recitales activos de la cartelera por artista (nombre parcial), género del artista y rango de fechas. Sin fechas devuelve los próximos.",
    inputSchema: z.object({
      artistName: z.string().optional().describe("Parte del nombre del artista"),
      genre: z.enum(GENRES).optional().describe("Género musical del artista"),
      from: z.string().optional().describe("Fecha desde, ISO 8601 (YYYY-MM-DD). Por defecto, hoy."),
      to: z.string().optional().describe("Fecha hasta, ISO 8601 (YYYY-MM-DD), inclusive."),
    }),
    execute: async ({ artistName, genre, from, to }) => {
      const filter: Record<string, unknown> = { active: true };
      if (artistName || genre) {
        const artistFilter: Record<string, unknown> = { active: true };
        if (artistName) artistFilter.name = { $regex: escapeRegex(artistName), $options: "i" };
        if (genre) artistFilter.genre = genre;
        filter.artist = { $in: await Artist.find(artistFilter).distinct("_id") };
      }
      const start = from ? new Date(from) : new Date();
      // "to" llega como día: se incluye completo hasta las 23:59 (hora argentina, UTC-3).
      const end = to ? new Date(`${to.slice(0, 10)}T23:59:59-03:00`) : undefined;
      if (Number.isNaN(start.getTime()) || (end && Number.isNaN(end.getTime()))) return { error: "Fecha inválida" };
      filter.date = { $gte: start, ...(end && { $lte: end }) };

      const events = await Event.find(filter).sort({ date: 1 }).limit(20).populate<{ artist: { name: string; genre: string } }>("artist", "name genre").lean();
      return events.map(({ _id, name, date, ticketPrice, soldOut, artist }) => ({
        id: String(_id),
        name,
        date: date.toISOString(),
        ticketPrice,
        soldOut,
        artist: artist.name,
        genre: artist.genre,
        detailUrl: `/events/${String(_id)}`,
      }));
    },
  }),
};

// Rate limit simple en memoria por IP.
// shortcut: cada instancia de Vercel tiene su propio contador; alcanza para frenar abusos, no es un límite global exacto.
const WINDOW_MS = 60_000;
const MAX_REQUESTS = 10;
const hits = new Map<string, { count: number; resetAt: number }>();

export function rateLimit(req: Request, res: Response, next: NextFunction) {
  const now = Date.now();
  const key = req.ip ?? "unknown";
  // Purga las IPs vencidas para que el Map no crezca mientras la instancia sigue viva.
  if (hits.size > 1000) for (const [ip, e] of hits) if (e.resetAt <= now) hits.delete(ip);
  const entry = hits.get(key);
  if (!entry || entry.resetAt <= now) {
    hits.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return next();
  }
  if (entry.count >= MAX_REQUESTS) {
    res.setHeader("Retry-After", Math.ceil((entry.resetAt - now) / 1000));
    throw new HttpError(429, "Demasiadas consultas al asistente. Probá de nuevo en un minuto.");
  }
  entry.count++;
  next();
}

export const agentRouter = Router();

agentRouter.post("/", rateLimit, async (req, res) => {
  const { messages } = bodySchema.parse(req.body);
  const apiKey = env.googleAiKey();
  if (!apiKey) throw new HttpError(503, "El asistente no está configurado (falta la API key del proveedor).");

  try {
    const { text } = await generateText({
      model: createGoogleGenerativeAI({ apiKey })(MODEL_ID),
      // La fecha de hoy le permite resolver "este mes" o "el finde" a un rango concreto.
      system: `${SYSTEM}\nHoy es ${new Date().toLocaleDateString("es-AR", { timeZone: "America/Argentina/Buenos_Aires", dateStyle: "full" })}. Las fechas de los recitales están en UTC: mostralas en hora argentina (UTC-3).`,
      messages,
      tools: { ...artistTools, ...eventTools },
      stopWhen: isStepCount(5),
      maxRetries: 1,
      // Corta antes que el límite de la función de Vercel, así el catch alcanza a responder 503.
      abortSignal: AbortSignal.timeout(25_000),
    });
    res.json({ reply: toPlainText(text) || "No encontré una respuesta para eso. ¿Probás preguntarlo de otra forma?" });
  } catch (err) {
    // Fallas del proveedor (cuota, key inválida, caída) → 503; el detalle queda en el log, no en la respuesta.
    console.error("Error del agente LLM:", err instanceof Error ? err.message : err);
    throw new HttpError(503, "El asistente no está disponible en este momento. Probá de nuevo más tarde.");
  }
});
