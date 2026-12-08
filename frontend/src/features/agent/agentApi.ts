import { api } from "../../app/api";

export type ChatMessage = { role: "user" | "assistant"; content: string };

// OPT-LLM: POST /api/agent recibe el historial y devuelve la respuesta del asistente.
const agentApi = api.injectEndpoints({
  endpoints: (build) => ({
    askAgent: build.mutation<{ reply: string }, ChatMessage[]>({
      query: (messages) => ({ url: "/agent", method: "POST", body: { messages } }),
    }),
  }),
});

export const { useAskAgentMutation } = agentApi;
