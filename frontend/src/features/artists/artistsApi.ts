import { api } from "../../app/api";

// Espejo de backend/src/schemas/artist.schema.ts.
export const GENRES = ["rock", "pop", "electronica", "folklore", "urbano", "jazz", "otro"] as const;
export type Genre = (typeof GENRES)[number];

export type Artist = {
  _id: string;
  name: string;
  genre: Genre;
  debutYear: number;
  international: boolean;
  imageUrl?: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
};

export type ArtistInput = Pick<Artist, "name" | "genre" | "debutYear" | "international"> & { imageUrl?: string };

type ListParams = { includeInactive?: boolean; genre?: Genre; q?: string; page?: number; limit?: number };

export type Paginated<T> = { data: T[]; page: number; limit: number; total: number; totalPages: number };

const artistsApi = api.injectEndpoints({
  endpoints: (build) => ({
    getArtists: build.query<Paginated<Artist>, ListParams | void>({
      query: (params) => ({ url: "/artists", params: params ?? undefined }),
      providesTags: ["Artist"],
    }),
    getArtist: build.query<Artist, string>({
      query: (id) => `/artists/${id}`,
      providesTags: ["Artist"],
    }),
    createArtist: build.mutation<Artist, ArtistInput>({
      query: (body) => ({ url: "/artists", method: "POST", body }),
      invalidatesTags: ["Artist"],
    }),
    updateArtist: build.mutation<Artist, { id: string; changes: Partial<ArtistInput> }>({
      query: ({ id, changes }) => ({ url: `/artists/${id}`, method: "PATCH", body: changes }),
      invalidatesTags: ["Artist"],
    }),
    setArtistActive: build.mutation<Artist, { id: string; active: boolean }>({
      query: ({ id, active }) => ({ url: `/artists/${id}/${active ? "activate" : "deactivate"}`, method: "PATCH" }),
      invalidatesTags: ["Artist"],
    }),
    deleteArtist: build.mutation<void, string>({
      query: (id) => ({ url: `/artists/${id}`, method: "DELETE" }),
      invalidatesTags: ["Artist"],
    }),
  }),
});

export const {
  useGetArtistsQuery,
  useGetArtistQuery,
  useCreateArtistMutation,
  useUpdateArtistMutation,
  useSetArtistActiveMutation,
  useDeleteArtistMutation,
} = artistsApi;

// Saca el mensaje de un error de la API ({ error, details? }) o uno genérico.
export function apiErrorMessage(err: unknown): string {
  const data = (err as { data?: { error?: string } } | undefined)?.data;
  return data?.error ?? "No se pudo completar la operación. Probá de nuevo.";
}
