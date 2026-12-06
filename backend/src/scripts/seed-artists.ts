// Carga o actualiza los artistas de ejemplo con npm run seed:artists.
import mongoose from "mongoose";
import { connectDB } from "../config/db.js";
import { Artist, type ArtistDoc } from "../models/artist.model.js";

// El año corresponde al primer álbum de cada banda o al primer álbum como solista.
const artists: Pick<ArtistDoc, "name" | "genre" | "debutYear" | "international">[] = [
  { name: "Gustavo Cerati", genre: "rock", debutYear: 1993, international: false },
  { name: "Indio Solari", genre: "rock", debutYear: 2004, international: false },
  { name: "Charly García", genre: "rock", debutYear: 1982, international: false },
  { name: "Luis Alberto Spinetta", genre: "rock", debutYear: 1971, international: false },
  { name: "Fito Páez", genre: "rock", debutYear: 1984, international: false },
  { name: "Andrés Calamaro", genre: "rock", debutYear: 1984, international: false },
  { name: "Divididos", genre: "rock", debutYear: 1989, international: false },
  { name: "Los Fabulosos Cadillacs", genre: "rock", debutYear: 1986, international: false },
  { name: "Michael Jackson", genre: "pop", debutYear: 1972, international: true },
  { name: "Queen", genre: "rock", debutYear: 1973, international: true },
];

await connectDB();

try {
  let created = 0;
  let updated = 0;

  for (const artist of artists) {
    const result = await Artist.updateOne(
      { name: artist.name },
      { $set: { ...artist, active: true } },
      { upsert: true, runValidators: true },
    );

    created += result.upsertedCount;
    updated += result.matchedCount;
  }

  console.log(`Artistas creados: ${created}. Artistas actualizados: ${updated}.`);
} finally {
  await mongoose.disconnect();
}
