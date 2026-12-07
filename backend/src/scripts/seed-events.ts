// Carga o actualiza los recitales de ejemplo con npm run seed:events (después de seed:artists).
import mongoose from "mongoose";
import { connectDB } from "../config/db.js";
import { Artist } from "../models/artist.model.js";
import { Event } from "../models/event.model.js";

// Fechas en 2027 para que sigan siendo futuras durante la corrección y el coloquio.
// Cerati, Spinetta y Michael Jackson fallecieron: sus fechas son shows tributo.
const events = [
  { artist: "Gustavo Cerati", name: "Tributo a Cerati — Sinfónico en el Teatro Colón", date: "2027-03-20T21:00:00-03:00", ticketPrice: 45000 },
  { artist: "Indio Solari", name: "Indio Solari y Los Fundamentalistas del Aire Acondicionado — Olavarría", date: "2027-03-27T20:00:00-03:00", ticketPrice: 38000, soldOut: true },
  { artist: "Charly García", name: "Charly García — Say No More en el Luna Park", date: "2027-04-10T21:00:00-03:00", ticketPrice: 52000 },
  { artist: "Luis Alberto Spinetta", name: "Tributo a Spinetta — Las Bandas Eternas", date: "2027-04-17T20:30:00-03:00", ticketPrice: 30000 },
  { artist: "Fito Páez", name: "Fito Páez — El amor después del amor en vivo", date: "2027-05-08T21:00:00-03:00", ticketPrice: 48000 },
  { artist: "Andrés Calamaro", name: "Andrés Calamaro — Honestidad Brutal Tour", date: "2027-05-22T21:00:00-03:00", ticketPrice: 42000 },
  { artist: "Divididos", name: "Divididos — La aplanadora del rock en Obras", date: "2027-06-05T21:00:00-03:00", ticketPrice: 35000 },
  { artist: "Los Fabulosos Cadillacs", name: "Los Fabulosos Cadillacs — Vasos Vacíos en Vélez", date: "2027-06-19T20:00:00-03:00", ticketPrice: 40000, soldOut: true },
  { artist: "Michael Jackson", name: "Tributo a Michael Jackson — Thriller Live", date: "2027-07-10T21:00:00-03:00", ticketPrice: 33000 },
  { artist: "Queen", name: "Tributo a Queen — God Save The Queen en el Movistar Arena", date: "2027-07-24T21:00:00-03:00", ticketPrice: 36000 },
  { artist: "Charly García", name: "Charly García — Clics Modernos aniversario", date: "2027-08-14T21:00:00-03:00", ticketPrice: 55000 },
];

await connectDB();

try {
  const names = [...new Set(events.map((e) => e.artist))];
  const found = await Artist.find({ name: { $in: names } }, { name: 1 });
  const idByName = new Map(found.map((a) => [a.name, a._id]));

  const missing = names.filter((n) => !idByName.has(n));
  if (missing.length > 0) {
    console.error(`Faltan artistas: ${missing.join(", ")}. Corré primero npm run seed:artists.`);
    process.exitCode = 1;
  } else {
    let created = 0;
    let updated = 0;

    for (const { artist, ...event } of events) {
      const result = await Event.updateOne(
        { name: event.name },
        { $set: { soldOut: false, ...event, date: new Date(event.date), artist: idByName.get(artist), active: true } },
        { upsert: true, runValidators: true },
      );

      created += result.upsertedCount;
      updated += result.matchedCount;
    }

    console.log(`Recitales creados: ${created}. Recitales actualizados: ${updated}.`);
  }
} finally {
  await mongoose.disconnect();
}
