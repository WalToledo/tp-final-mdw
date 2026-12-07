import { api } from "../../app/api";
import type { Artist } from "../artists/artistsApi";

export type Event = {
  _id: string;
  name: string;
  date: string;
  ticketPrice: number;
  soldOut: boolean;
  posterUrl?: string;
  // El backend lo devuelve populado con estos campos.
  artist: Pick<Artist, "_id" | "name" | "genre" | "imageUrl">;
  active: boolean;
  createdAt: string;
  updatedAt: string;
};

export type EventInput = {
  name: string;
  date: string;
  ticketPrice: number;
  soldOut: boolean;
  posterUrl?: string;
  artist: string;
};

type ListParams = { includeInactive?: boolean; artist?: string; from?: string; to?: string };

const eventsApi = api.injectEndpoints({
  endpoints: (build) => ({
    getEvents: build.query<Event[], ListParams | void>({
      query: (params) => ({ url: "/events", params: params ?? undefined }),
      transformResponse: (res: { data: Event[] }) => res.data,
      // También "Artist": cada evento trae el artista populado, y editarlo cambia lo que se muestra.
      providesTags: ["Event", "Artist"],
    }),
    getEvent: build.query<Event, string>({
      query: (id) => `/events/${id}`,
      providesTags: ["Event", "Artist"],
    }),
    createEvent: build.mutation<Event, EventInput>({
      query: (body) => ({ url: "/events", method: "POST", body }),
      invalidatesTags: ["Event"],
    }),
    updateEvent: build.mutation<Event, { id: string; changes: Partial<EventInput> }>({
      query: ({ id, changes }) => ({ url: `/events/${id}`, method: "PATCH", body: changes }),
      invalidatesTags: ["Event"],
    }),
    setEventActive: build.mutation<Event, { id: string; active: boolean }>({
      query: ({ id, active }) => ({ url: `/events/${id}/${active ? "activate" : "deactivate"}`, method: "PATCH" }),
      invalidatesTags: ["Event"],
    }),
    deleteEvent: build.mutation<void, string>({
      query: (id) => ({ url: `/events/${id}`, method: "DELETE" }),
      invalidatesTags: ["Event"],
    }),
  }),
});

export const {
  useGetEventsQuery,
  useGetEventQuery,
  useCreateEventMutation,
  useUpdateEventMutation,
  useSetEventActiveMutation,
  useDeleteEventMutation,
} = eventsApi;

const dateFormat = new Intl.DateTimeFormat("es-AR", { dateStyle: "medium", timeStyle: "short" });
const priceFormat = new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 });

export const formatDate = (iso: string) => dateFormat.format(new Date(iso));
export const formatPrice = (n: number) => (n === 0 ? "Gratis" : priceFormat.format(n));

// Fecha local de hoy "YYYY-MM-DD" (sv-SE usa ese formato). Es un string estable: no dispara un pedido nuevo
// en cada render. El backend la toma como 00:00 UTC, así que incluye todos los shows de hoy en Argentina.
export const today = () => new Date().toLocaleDateString("sv-SE");
