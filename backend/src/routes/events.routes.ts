import { Router } from "express";
import {
  activateEvent,
  createEvent,
  deactivateEvent,
  deleteEvent,
  getEvent,
  listEvents,
  updateEvent,
} from "../controllers/events.controller.js";
import { requireAdmin } from "../middlewares/auth.js";

export const eventsRouter = Router();

eventsRouter.get("/", listEvents);
eventsRouter.get("/:id", getEvent);
eventsRouter.post("/", requireAdmin, createEvent);
eventsRouter.patch("/:id", requireAdmin, updateEvent);
eventsRouter.patch("/:id/deactivate", requireAdmin, deactivateEvent);
eventsRouter.patch("/:id/activate", requireAdmin, activateEvent);
eventsRouter.delete("/:id", requireAdmin, deleteEvent);
