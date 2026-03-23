"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import { ArrowLeft } from "lucide-react";
import { Inter } from "next/font/google";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";

type Lang = "ua" | "en";

type Persona = {
  id: string;
  name: string;
  gender: string;
  persona_role: string;
  language: string;
  description?: string;
  avatar_url?: string | null;
  quiz_answers?: Record<string, unknown>;
};

type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
};

const inter = Inter({
  subsets: ["latin", "cyrillic"],
  display: "swap",
});

const fadeInUp = {
  initial: { opacity: 0, y: 18 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.2 },
  transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] as const },
};

const glassMotion = {
  initial: { opacity: 0, y: 10, scale: 0.99 },
  whileInView: { opacity: 1, y: 0, scale: 1 },
  viewport: { once: true, amount: 0.2 },
  transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] as const },
};

function langFromPersona(personaLanguage: string): Lang {
  if (personaLanguage?.toLowerCase?.() === "uk") return "ua";
  return "en";
}

export default function ChatPage() {
  const router = useRouter();
  const { status } = useSession();

  const [personas, setPersonas] = useState<Persona[]>([]);
  const [selectedPersonaId, setSelectedPersonaId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);

  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const listRef = useRef<HTMLDivElement | null>(null);

  const personaFromState = useMemo(() => personas.find((p) => p.id === selectedPersonaId) ?? null, [personas, selectedPersonaId]);
  const lang = useMemo(() => (personaFromState ? langFromPersona(personaFromState.language) : ("en" as Lang)), [personaFromState]);
  const isUa = lang === "ua";

  const copy = useMemo(
    () => ({
      back: isUa ? "Персонажі" : "Personas",
      placeholder: isUa ? "Напиши повідомлення..." : "Type a message...",
      send: isUa ? "Надіслати" : "Send",
      assistantTyping: isUa ? "Думаю..." : "Thinking...",
      noPersonas: isUa ? "Створи хоча б одного персонажа, щоб почати чат." : "Create at least one persona to start.",
    }),
    [isUa]
  );

  useEffect(() => {
    if (status === "unauthenticated") router.replace("/auth");
  }, [status, router]);

  useEffect(() => {
    const run = async () => {
      const res = await fetch("/api/personas/list", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as { personas?: Persona[] };
      const list = data.personas ?? [];
      setPersonas(list);

      const personaIdFromUrl =
        typeof window !== "undefined" ? new URL(window.location.href).searchParams.get("personaId") : null;
      if (personaIdFromUrl && list.some((p) => p.id === personaIdFromUrl)) {
        setSelectedPersonaId(personaIdFromUrl);
      } else if (list[0]?.id) {
        setSelectedPersonaId(list[0].id);
      }
    };
    void run();
  }, []);

  useEffect(() => {
    const run = async () => {
      if (!selectedPersonaId) return;
      const res = await fetch(`/api/messages/list?personaId=${encodeURIComponent(selectedPersonaId)}`, { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as { messages?: ChatMessage[] };
      setMessages(data.messages ?? []);
    };
    void run();
  }, [selectedPersonaId]);

  useEffect(() => {
    const el = listRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [messages, isTyping]);

  const sendMessage = async () => {
    const personaId = selectedPersonaId;
    if (!personaId) return;
    if (isTyping) return;

    const text = input.trim();
    if (!text) return;

    const userMsg: ChatMessage = { id: crypto.randomUUID(), role: "user", content: text };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setIsTyping(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
        body: JSON.stringify({
          personaId,
          message: text,
          lang,
        }),
      });

      if (!res.ok) {
        const err = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(err?.error ?? `Request failed: ${res.status}`);
      }

      const data = (await res.json()) as { text?: string };
      const assistantText = data.text?.trim();
      if (!assistantText) throw new Error("Empty AI response.");

      const assistantMsg: ChatMessage = { id: crypto.randomUUID(), role: "assistant", content: assistantText };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch {
      const fallback = isUa
        ? "Сталася помилка під час запиту до AI. Спробуй ще раз."
        : "Something went wrong while contacting AI. Please try again.";
      setMessages((prev) => [...prev, { id: crypto.randomUUID(), role: "assistant", content: fallback }]);
    } finally {
      setIsTyping(false);
    }
  };

  return (
    <div className={`min-h-screen bg-[#000000] text-[#FFFFFF] ${inter.className}`}>
      <div className="min-h-screen grid grid-cols-1 md:grid-cols-[280px_1fr]">
        <aside className="border-r border-gray-800 px-4 py-6">
          <div className="font-bold tracking-tight">digital.soul</div>
          <div className="mt-6">
            <button
              type="button"
              onClick={() => router.replace("/personas/new")}
              className="w-full rounded-md bg-white text-black font-semibold tracking-tight px-4 py-2 text-sm transition-transform hover:scale-105"
            >
              + New persona
            </button>
          </div>

          <div className="mt-6">
            <div className="text-xs text-gray-500 tracking-widest uppercase">Personas</div>
            <div className="mt-3 space-y-2">
              {personas.map((p) => {
                const active = p.id === selectedPersonaId;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setSelectedPersonaId(p.id);
                      router.replace(`/chat?personaId=${encodeURIComponent(p.id)}`);
                    }}
                    className={[
                      "w-full text-left rounded-md border px-3 py-3 transition",
                      active ? "border-gray-600 bg-white/5" : "border-gray-800 bg-[#000000] hover:border-gray-600",
                    ].join(" ")}
                  >
                    <div className="flex items-center gap-3">
                      {p.avatar_url ? (
                        <img src={p.avatar_url} alt="" className="h-9 w-9 rounded-md border border-gray-800 object-cover" />
                      ) : (
                        <div className="h-9 w-9 rounded-md border border-gray-800" />
                      )}
                      <div>
                        <div className="font-bold tracking-tight text-sm">{p.name}</div>
                        <div className="text-xs text-gray-400">{p.persona_role}</div>
                      </div>
                    </div>
                  </button>
                );
              })}
              {!personas.length ? <div className="text-sm text-gray-500 mt-3">{copy.noPersonas}</div> : null}
            </div>
          </div>
        </aside>

        <main className="px-4 sm:px-6 py-8">
          <motion.header className="flex items-center justify-between" {...fadeInUp}>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => router.replace("/personas")}
                className="inline-flex items-center gap-2 rounded-md border border-gray-800 bg-[#000000] px-3 py-2 text-sm font-semibold tracking-tight transition hover:scale-105"
              >
                <ArrowLeft className="h-4 w-4" />
                {copy.back}
              </button>
            </div>
            <div className="text-sm text-gray-400">
              {personaFromState ? `${personaFromState.name} · ${personaFromState.persona_role}` : ""}
            </div>
          </motion.header>

          <motion.section
            className="mt-6 rounded-md border border-gray-800/70 bg-white/5 backdrop-blur-xl p-4 sm:p-6"
            {...glassMotion}
          >
            {!selectedPersonaId ? (
              <div className="h-[60vh] flex items-center justify-center text-gray-400 text-sm">{copy.noPersonas}</div>
            ) : (
              <>
                <div ref={listRef} className="h-[60vh] overflow-auto pr-1">
                  <div className="flex flex-col gap-3">
                    {messages.map((m) => (
                      <motion.div
                        key={m.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] as const }}
                        className={m.role === "user" ? "self-end max-w-[85%]" : "self-start max-w-[85%]"}
                      >
                        <div
                          className={[
                            "rounded-md border px-3 py-2 text-sm leading-relaxed",
                            m.role === "user"
                              ? "border-gray-800 bg-white text-black"
                              : "border-gray-800 bg-[#000000] text-gray-200",
                          ].join(" ")}
                        >
                          {m.content}
                        </div>
                      </motion.div>
                    ))}

                    {isTyping ? (
                      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.25 }} className="self-start">
                        <div className="rounded-md border border-gray-800 bg-[#000000] px-3 py-2 text-sm text-gray-300">
                          {copy.assistantTyping}
                        </div>
                      </motion.div>
                    ) : null}
                  </div>
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void sendMessage();
                  }}
                  className="mt-4 flex items-end gap-3"
                >
                  <input
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder={copy.placeholder}
                    className="w-full rounded-md border border-gray-800 bg-[#000000] px-3 py-3 text-sm text-white placeholder:text-gray-600 outline-none focus:border-gray-600"
                  />

                  <button
                    type="submit"
                    className="rounded-md bg-white text-black px-4 py-3 text-sm font-semibold tracking-tight transition-transform hover:scale-105 disabled:opacity-60"
                    disabled={!input.trim()}
                  >
                    {copy.send}
                  </button>
                </form>
              </>
            )}
          </motion.section>
        </main>
      </div>
    </div>
  );
}

