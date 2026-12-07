import { model, Schema, type InferSchemaType } from "mongoose";

const eventSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 120 },
    date: { type: Date, required: true },
    ticketPrice: { type: Number, required: true, min: 0 },
    soldOut: { type: Boolean, default: false },
    posterUrl: { type: String },
    artist: { type: Schema.Types.ObjectId, ref: "Artist", required: true },
    // Baja lógica: los inactivos no se muestran en la cartelera.
    active: { type: Boolean, default: true },
  },
  { timestamps: true },
);

export type EventDoc = InferSchemaType<typeof eventSchema>;
export const Event = model("Event", eventSchema);
