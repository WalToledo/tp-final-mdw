import { Router } from "express";
import {
  activateArtist,
  createArtist,
  deactivateArtist,
  deleteArtist,
  getArtist,
  listArtists,
  updateArtist,
} from "../controllers/artists.controller.js";
import { requireAdmin } from "../middlewares/auth.js";

export const artistsRouter = Router();

artistsRouter.get("/", listArtists);
artistsRouter.get("/:id", getArtist);
artistsRouter.post("/", requireAdmin, createArtist);
artistsRouter.patch("/:id", requireAdmin, updateArtist);
artistsRouter.patch("/:id/deactivate", requireAdmin, deactivateArtist);
artistsRouter.patch("/:id/activate", requireAdmin, activateArtist);
artistsRouter.delete("/:id", requireAdmin, deleteArtist);
