import type { Request, Response } from "express";
import { loadSession } from "../middlewares/auth.js";
import { Artist } from "../models/artist.model.js";
import { Event } from "../models/event.model.js";
import { createArtistSchema, listArtistsQuerySchema, updateArtistSchema } from "../schemas/artist.schema.js";
import { HttpError } from "../utils/httpError.js";

const isAdmin = async (req: Request) => (await loadSession(req))?.user.role === "admin";

async function findOr404(id: string) {
  const artist = await Artist.findById(id);
  if (!artist) throw new HttpError(404, "El artista no existe");
  return artist;
}

export async function listArtists(req: Request, res: Response) {
  const { genre, q, includeInactive, page, limit } = listArtistsQuerySchema.parse(req.query);

  const filter: Record<string, unknown> = {};
  if (includeInactive === "true") {
    const data = await loadSession(req);
    if (!data) throw new HttpError(401, "Tenés que iniciar sesión");
    if (data.user.role !== "admin") throw new HttpError(403, "No tenés permisos de administrador");
  } else {
    filter.active = true;
  }
  if (genre) filter.genre = genre;
  if (q) filter.name = { $regex: q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" };

  const [data, total] = await Promise.all([
    Artist.find(filter)
      .sort({ name: 1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Artist.countDocuments(filter),
  ]);

  res.json({ data, page, limit, total, totalPages: Math.ceil(total / limit) });
}

export async function getArtist(req: Request<{ id: string }>, res: Response) {
  const artist = await findOr404(req.params.id);
  // Un artista dado de baja solo lo ve el admin.
  if (!artist.active && !(await isAdmin(req))) throw new HttpError(404, "El artista no existe");
  res.json(artist);
}

export async function createArtist(req: Request, res: Response) {
  res.status(201).json(await Artist.create(createArtistSchema.parse(req.body)));
}

export async function updateArtist(req: Request<{ id: string }>, res: Response) {
  const changes = updateArtistSchema.parse(req.body);
  const artist = await Artist.findByIdAndUpdate(req.params.id, changes, {
    returnDocument: "after",
    runValidators: true,
  });
  if (!artist) throw new HttpError(404, "El artista no existe");
  res.json(artist);
}

const setActive = (active: boolean) => async (req: Request<{ id: string }>, res: Response) => {
  const artist = await findOr404(req.params.id);
  artist.active = active;
  res.json(await artist.save());
};

export const deactivateArtist = setActive(false);
export const activateArtist = setActive(true);

export async function deleteArtist(req: Request<{ id: string }>, res: Response) {
  const artist = await findOr404(req.params.id);
  if (artist.active) throw new HttpError(409, "Primero dalo de baja: solo se eliminan definitivamente artistas inactivos");
  const events = await Event.countDocuments({ artist: artist._id });
  if (events > 0) throw new HttpError(409, `El artista tiene ${events} eventos asociados`);
  await artist.deleteOne();
  res.status(204).end();
}
