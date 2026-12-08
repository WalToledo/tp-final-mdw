import { type FormEvent, useState } from "react";
import { apiErrorMessage } from "../features/artists/artistsApi";
import { type ChatMessage, useAskAgentMutation } from "../features/agent/agentApi";

// Chat con el asistente de la cartelera (Francisco, OPT-LLM). Público: el backend limita 10 pedidos/min por IP.
const MAX_MESSAGES = 20; // mismo tope que el backend
const EXAMPLES = ["¿Qué recitales de rock hay este mes?", "¿Cuándo toca Charly García?", "¿Qué shows están agotados?"];

export default function Assistant() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [askAgent, { isLoading, error, reset }] = useAskAgentMutation();

  const send = async (text: string) => {
    const content = text.trim();
    if (!content || isLoading) return;
    // Se mandan los últimos mensajes: el backend rechaza historiales de más de 20.
    const history = [...messages, { role: "user" as const, content }].slice(-MAX_MESSAGES);
    setMessages(history);
    setInput("");
    reset();
    try {
      const { reply } = await askAgent(history).unwrap();
      setMessages([...history, { role: "assistant", content: reply }]);
    } catch {
      // El error queda en `error` y se muestra abajo; la pregunta vuelve al campo para reintentar.
      setMessages(messages);
      setInput(content);
    }
  };

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    send(input);
  };

  return (
    <section className="mx-auto max-w-3xl space-y-6">
      <header className="page-heading">
        <h1 className="page-title">Asistente</h1>
        <p className="text-muted">Preguntale por artistas, fechas y precios de la cartelera.</p>
      </header>

      {messages.length === 0 && (
        <div className="flex flex-wrap gap-2">
          {EXAMPLES.map((example) => (
            <button key={example} type="button" className="btn btn-compact" onClick={() => send(example)}>
              {example}
            </button>
          ))}
        </div>
      )}

      <ol aria-label="Conversación" aria-live="polite" className="space-y-4">
        {messages.map((m, i) => (
          <li
            key={i}
            className={`max-w-[85%] border border-line p-3 whitespace-pre-line ${
              m.role === "user" ? "ml-auto bg-raised" : "bg-surface"
            }`}
          >
            <span className="sr-only">{m.role === "user" ? "Vos: " : "Asistente: "}</span>
            {m.content}
          </li>
        ))}
      </ol>

      {isLoading && <p role="status" className="loading-state">Pensando…</p>}
      {error && (
        <p role="alert" className="notice-error">
          {apiErrorMessage(error)}
        </p>
      )}

      <form onSubmit={onSubmit} className="flex gap-2 sm:gap-3">
        <input
          aria-label="Tu pregunta"
          placeholder="Escribí tu pregunta"
          maxLength={2000}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          className="input"
        />
        <button type="submit" disabled={isLoading || !input.trim()} className="btn btn-primary">
          Enviar
        </button>
      </form>
    </section>
  );
}
