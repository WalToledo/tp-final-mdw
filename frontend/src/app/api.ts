import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";

export type HealthResponse = {
  status: "ok" | "error";
  db: "connected" | "disconnected";
  message?: string;
};

export type Me = {
  user: { id: string; name: string; email: string; role?: string | null };
};

// API base de RTK Query. Todas las rutas son relativas a /api:
// - en desarrollo las reenvía el proxy de Vite,
// - en producción las reenvía Vercel (vercel.json).
// credentials: "include" envía la cookie de sesión de Better Auth.
// Cada integrante agrega sus endpoints con api.injectEndpoints() en su propio archivo.
export const api = createApi({
  reducerPath: "api",
  baseQuery: fetchBaseQuery({ baseUrl: "/api", credentials: "include" }),
  tagTypes: ["Artist", "Event", "Session"],
  endpoints: (build) => ({
    getHealth: build.query<HealthResponse, void>({
      query: () => "/health",
    }),
    // 401 (sin sesión) llega como error: isError === no autenticado.
    getMe: build.query<Me, void>({
      query: () => "/me",
      providesTags: ["Session"],
    }),
  }),
});

export const { useGetHealthQuery, useGetMeQuery } = api;
