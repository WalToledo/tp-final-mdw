import type { Request, Response } from "express";
import { loadSession } from "../middlewares/auth.js";
import { Artist } from "../models/artist.model.js";
import { Event } from "../models/event.model.js";
import { createEventSchema, listEventsQuerySchema, updateEventSchema } from "../schemas/event.schema.js";
import { HttpError } from "../utils/httpError.js";

// Datos del artista que viajan con cada evento.
const ARTIST_FIELDS = "name genre imageUrl";

const isAdmin = async (req: Request) => (await loadSession(req))?.user.role === "admin";

async function findOr404(id: string) {
  const event = await Event.findById(id);
  if (!event) throw new HttpError(404, "El evento no existe");
  return event;
}

// Alta o edición: el artista tiene que existir y estar activo.
async function assertActiveArtist(id: string) {
  const artist = await Artist.findById(id);
  if (!artist) throw new HttpError(400, "El artista seleccionado no existe");
  if (!artist.active) throw new HttpError(400, "El artista seleccionado no está activo");
}

export async function listEvents(req: Request, res: Response) {
  const { from, to, artist, includeInactive, page, limit } = listEventsQuerySchema.parse(req.query);

  const filter: Record<string, unknown> = {};
  if (includeInactive === "true") {
    const data = await loadSession(req);
    if (!data) throw new HttpError(401, "Tenés que iniciar sesión");
    if (data.user.role !== "admin") throw new HttpError(403, "No tenés permisos de administrador");
  } else {
    filter.active = true;
  }
  if (from || to) filter.date = { ...(from && { $gte: from }), ...(to && { $lte: to }) };
  if (artist) filter.artist = artist;

  const [data, total] = await Promise.all([
    Event.find(filter)
      .sort({ date: 1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate("artist", ARTIST_FIELDS),
    Event.countDocuments(filter),
  ]);

  res.json({ data, page, limit, total, totalPages: Math.ceil(total / limit) });
}

export async function getEvent(req: Request<{ id: string }>, res: Response) {
  const event = await Event.findById(req.params.id).populate("artist", ARTIST_FIELDS);
  // Un evento dado de baja solo lo ve el admin.
  if (!event || (!event.active && !(await isAdmin(req)))) throw new HttpError(404, "El evento no existe");
  res.json(event);
}

export async function createEvent(req: Request, res: Response) {
  const input = createEventSchema.parse(req.body);
  await assertActiveArtist(input.artist);
  const event = await Event.create(input);
  res.status(201).json(await event.populate("artist", ARTIST_FIELDS));
}

export async function updateEvent(req: Request<{ id: string }>, res: Response) {
  const changes = updateEventSchema.parse(req.body);
  if (changes.artist) await assertActiveArtist(changes.artist);
  const event = await Event.findByIdAndUpdate(req.params.id, changes, {
    returnDocument: "after",
    runValidators: true,
  }).populate("artist", ARTIST_FIELDS);
  if (!event) throw new HttpError(404, "El evento no existe");
  res.json(event);
}

const setActive = (active: boolean) => async (req: Request<{ id: string }>, res: Response) => {
  const event = await findOr404(req.params.id);
  event.active = active;
  await event.save();
  res.json(await event.populate("artist", ARTIST_FIELDS));
};

export const deactivateEvent = setActive(false);
export const activateEvent = setActive(true);

export async function deleteEvent(req: Request<{ id: string }>, res: Response) {
  const event = await findOr404(req.params.id);
  if (event.active) throw new HttpError(409, "Primero dalo de baja: solo se eliminan definitivamente eventos inactivos");
  await event.deleteOne();
  res.status(204).end();
}
