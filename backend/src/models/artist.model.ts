import { model, Schema, type InferSchemaType } from "mongoose";
import { GENRES } from "../schemas/artist.schema.js";

const artistSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 100 },
    genre: { type: String, required: true, enum: GENRES },
    debutYear: { type: Number, required: true, min: 1900 },
    international: { type: Boolean, default: false },
    imageUrl: { type: String },
    // Baja lógica: los inactivos no se muestran en la vista pública.
    active: { type: Boolean, default: true },
  },
  { timestamps: true },
);

export type ArtistDoc = InferSchemaType<typeof artistSchema>;
export const Artist = model("Artist", artistSchema);
