"use client";

import { FormEvent, useState } from "react";
import Image from "next/image";
import { Bot, Leaf, Send, Sparkles, Sprout, User } from "lucide-react";

import { Button } from "@/components/ui/button";

type ChatMessage = {
  id: number;
  role: "user" | "assistant";
  text: string;
};

const suggestions = [
  "How do I pre-order a harvest batch?",
  "What crops are available on KrishiHut?",
  "How does payment work?",
];

const initialMessages: ChatMessage[] = [
  {
    id: 1,
    role: "assistant",
    text: "Assalamualikum! I am your KrishiHut farming assistant. Ask me about crops, harvest batches, or how pre-orders work.",
  },
];

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";

export default function AiChatPage() {
  const [messages, setMessages] = useState<ChatMessage[]>(initialMessages);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  async function sendMessage(text: string) {
    const trimmed = text.trim();
    if (!trimmed || loading) return;

    const userMessage: ChatMessage = { id: Date.now(), role: "user", text: trimmed };
    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setLoading(true);

    try {
      const response = await fetch(`${API_URL}/api/v1/chats`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ text: trimmed }),
      });

      const body = (await response.json().catch(() => null)) as
        | { success?: boolean; message?: string; data?: { reply?: string } }
        | null;

      let replyText = "Sorry, I could not get a reply right now.";

      if (response.status === 401) {
        replyText = "Please log in to chat.";
      } else if (response.ok && body?.data?.reply) {
        replyText = body.data.reply;
      } else if (body?.message) {
        replyText = body.message;
      }

      setMessages((prev) => [
        ...prev,
        { id: Date.now() + 1, role: "assistant", text: replyText },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now() + 1,
          role: "assistant",
          text: "Could not reach the server. Please try again.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void sendMessage(input);
  }

  return (
    <main className="brand-surface relative overflow-hidden bg-[#F7F4EE] text-foreground">
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="absolute -top-24 -left-24 size-72 rounded-full bg-[#2E8B57]/10 blur-3xl" />
        <div className="absolute top-32 right-0 size-80 rounded-full bg-[#DCEB9A]/35 blur-3xl" />
        <div className="absolute bottom-0 left-1/3 size-72 rounded-full bg-[#8ECF9A]/15 blur-3xl" />
      </div>

      <div className="relative mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
        <div className="grid gap-8 lg:grid-cols-[340px_minmax(0,1fr)] lg:items-start">
          <div className="space-y-5">
            <div>
              <p className="inline-flex items-center gap-2 rounded-full border border-[#2E8B57]/15 bg-white/70 px-3 py-1 text-xs font-semibold tracking-[0.12em] text-[#2E8B57] uppercase">
                <Sparkles aria-hidden className="size-3.5" />
                AI Farm Assistant
              </p>
              <h1 className="mt-4 text-3xl font-bold tracking-tight text-[#1F3A2A] sm:text-4xl">
                Chat with KrishiHut
              </h1>
              <p className="mt-3 max-w-md text-sm leading-relaxed text-[#3F4A3F]/75 sm:text-base">
                Your friendly guide for fresh harvests. Ask about crops, batches, and pre-ordering straight from local farmers.
              </p>
            </div>

            <div className="relative overflow-hidden rounded-3xl border border-[#DCE8D7] bg-gradient-to-b from-[#EEF7EF] to-[#F9FBF5] p-5 shadow-[0_20px_50px_-30px_rgba(46,139,87,0.45)]">
              <div aria-hidden className="absolute -right-6 -bottom-6 size-32 rounded-full bg-[#CFE6B8]/50 blur-2xl" />
              <div className="relative flex items-end justify-between gap-4">
                <div>
                  <p className="flex items-center gap-2 text-sm font-semibold text-[#2E6B45]">
                    <Sprout aria-hidden className="size-4" />
                    From farm to your home
                  </p>
                  <p className="mt-2 text-xs leading-relaxed text-[#4A5A4A]/75">
                    Get simple answers about seasonal harvests and pre-orders.
                  </p>
                </div>
                <Image
                  src="/farmer-illustration.svg"
                  alt="Bangladeshi farmer illustration"
                  width={140}
                  height={140}
                  className="h-auto w-28 shrink-0 drop-shadow-sm sm:w-32"
                />
              </div>
            </div>

            <div className="rounded-3xl border border-[#E4DDD0] bg-white/75 p-4 backdrop-blur-sm">
              <p className="flex items-center gap-2 text-xs font-semibold tracking-[0.1em] text-[#5B6A57] uppercase">
                <Leaf aria-hidden className="size-3.5 text-[#2E8B57]" />
                Try asking
              </p>
              <div className="mt-3 flex flex-col gap-2">
                {suggestions.map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    onClick={() => void sendMessage(suggestion)}
                    disabled={loading}
                    className="rounded-2xl border border-[#E6E1D8] bg-[#FBFAF6] px-4 py-3 text-left text-sm text-[#314033] transition-colors hover:border-[#9FC9AE] hover:bg-[#F1F8F3] disabled:opacity-60"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex min-h-[600px] flex-col overflow-hidden rounded-[28px] border border-[#DDE7D8] bg-white/90 shadow-[0_24px_70px_-35px_rgba(31,58,42,0.35)] backdrop-blur-sm">
            <div className="flex items-center gap-3 border-b border-[#E7ECE4] bg-gradient-to-r from-[#F3F9F4] to-[#FBFCF8] px-5 py-4">
              <div className="flex size-10 items-center justify-center rounded-2xl bg-[#2E8B57] text-white shadow-sm">
                <Bot aria-hidden className="size-5" />
              </div>
              <div>
                <p className="text-sm font-semibold text-[#1F3A2A]">KrishiHut Assistant</p>
                <p className="text-xs text-[#5E6E60]">Fresh answers, farm-friendly help</p>
              </div>
              <span className="ml-auto inline-flex items-center gap-1.5 rounded-full bg-[#ECF7EF] px-3 py-1 text-[11px] font-medium text-[#2E7A50]">
                <span className="size-1.5 rounded-full bg-[#3AA565]" />
                {loading ? "Thinking..." : "Online"}
              </span>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto bg-[linear-gradient(180deg,#FCFDFB_0%,#F7FAF5_100%)] px-4 py-5 sm:px-6">
              {messages.map((message) => {
                const isUser = message.role === "user";
                return (
                  <div
                    key={message.id}
                    className={`flex items-start gap-3 ${isUser ? "justify-end" : "justify-start"}`}
                  >
                    {!isUser ? (
                      <div className="mt-1 flex size-8 shrink-0 items-center justify-center rounded-full bg-[#E7F3EA] text-[#2E8B57] ring-1 ring-[#D5E8D9]">
                        <Bot aria-hidden className="size-4" />
                      </div>
                    ) : null}

                    <div
                      className={`max-w-[82%] rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-sm ${
                        isUser
                          ? "rounded-br-md bg-[#2E8B57] text-white"
                          : "rounded-bl-md border border-[#E5ECE2] bg-white text-[#2C3A2E]"
                      }`}
                    >
                      <p
                        className={`mb-1 text-[11px] font-semibold uppercase tracking-[0.08em] ${
                          isUser ? "text-white/75" : "text-[#2E8B57]"
                        }`}
                      >
                        {isUser ? "You" : "Assistant"}
                      </p>
                      <p>{message.text}</p>
                    </div>

                    {isUser ? (
                      <div className="mt-1 flex size-8 shrink-0 items-center justify-center rounded-full bg-[#F2EDE6] text-[#6B6258] ring-1 ring-[#E8E0D6]">
                        <User aria-hidden className="size-4" />
                      </div>
                    ) : null}
                  </div>
                );
              })}
              {loading ? (
                <p className="text-xs text-[#6D7A6D]">Assistant is typing...</p>
              ) : null}
            </div>

            <form onSubmit={handleSubmit} className="border-t border-[#E7ECE4] bg-white p-4 sm:p-5">
              <div className="flex items-end gap-3">
                <label htmlFor="chat-message" className="sr-only">
                  Type your message
                </label>
                <textarea
                  id="chat-message"
                  value={input}
                  onChange={(event) => setInput(event.target.value)}
                  placeholder="Ask about crops, harvest dates, or pre-orders..."
                  rows={2}
                  className="min-h-[56px] flex-1 resize-none rounded-2xl border border-[#DCE5D8] bg-[#FBFCFA] px-4 py-3 text-sm text-[#1F3A2A] outline-none placeholder:text-[#7A877A] focus-visible:border-[#8FC5A5] focus-visible:ring-3 focus-visible:ring-[#2E8B57]/15"
                />
                <Button
                  type="submit"
                  disabled={loading}
                  className="h-[56px] gap-2 rounded-2xl bg-[#2E8B57] px-5 text-white hover:bg-[#256F46]"
                >
                  <Send aria-hidden className="size-4" />
                  {loading ? "Sending..." : "Send"}
                </Button>
              </div>
              <p className="mt-2 text-[11px] text-[#6D7A6D]">
                Please log in to use chat. Replies are generated from the server.
              </p>
            </form>
          </div>
        </div>
      </div>
    </main>
  );
}
