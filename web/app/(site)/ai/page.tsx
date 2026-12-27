"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import Image from "next/image";
import ReactMarkdown from "react-markdown";
import { Bot, Leaf, Send, Sparkles, Sprout, User } from "lucide-react";

import { useAuth } from "@/components/auth-provider";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";

type ChatMessage = { id: number; role: "user" | "assistant"; text: string };

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";

const suggestionsByRole: Record<string, string[]> = {
  guest: [
    "What is KrishiHut and how does it work?",
    "What crops are available right now?",
    "How do I register as a buyer or operator?",
  ],
  user: [
    "How do I pre-order a harvest batch?",
    "How does payment and delivery work?",
    "Give me storage tips for fresh vegetables.",
  ],
  operator: [
    "How do I create a harvest batch?",
    "Why is my operator account not verified?",
    "How can I manage pricing and availability?",
  ],
  admin: [
    "How do I verify an operator?",
    "How does crop management work?",
    "What can I monitor from the admin dashboard?",
  ],
};

const initialMessages: ChatMessage[] = [
  { id: 1, role: "assistant", text: "Assalamualikum! I am your KrishiHut farming assistant. Ask me about crops, harvest batches, or how pre-orders work." },
];

function ChatBubble({ message }: { message: ChatMessage }) {
  const isUser = message.role === "user";
  return (
    <div className={`flex items-start gap-3 ${isUser ? "justify-end" : "justify-start"}`}>
      {!isUser && (
        <div className="mt-1 flex size-8 shrink-0 items-center justify-center rounded-full bg-[#E7F3EA] text-[#2E8B57] ring-1 ring-[#D5E8D9]">
          <Bot aria-hidden className="size-4" />
        </div>
      )}
      <div className={`max-w-[82%] rounded-2xl px-4 py-3 text-sm shadow-sm ${isUser ? "rounded-br-md bg-[#2E8B57] text-white" : "rounded-bl-md border border-[#E5ECE2] bg-white text-[#2C3A2E]"}`}>
        <p className={`mb-2 text-[11px] font-semibold uppercase tracking-[0.08em] ${isUser ? "text-white/75" : "text-[#2E8B57]"}`}>
          {isUser ? "You" : "Assistant"}
        </p>
        {isUser ? (
          <p className="whitespace-pre-wrap leading-relaxed">{message.text}</p>
        ) : (
          <ReactMarkdown
            components={{
              p: (props) => <p className="my-1.5 leading-relaxed" {...props} />,
              h2: (props) => <h2 className="mt-3 mb-1 font-semibold text-[#1F3A2A]" {...props} />,
              h3: (props) => <h3 className="mt-3 mb-1 font-semibold text-[#1F3A2A]" {...props} />,
              ul: (props) => <ul className="my-2 list-disc space-y-1 pl-5" {...props} />,
              ol: (props) => <ol className="my-2 list-decimal space-y-1 pl-5" {...props} />,
              li: (props) => <li className="leading-relaxed" {...props} />,
              hr: () => <hr className="my-3 border-[#DCE6D8]" />,
              strong: (props) => <strong className="font-semibold" {...props} />,
            }}
          >
            {message.text}
          </ReactMarkdown>
        )}
      </div>
      {isUser && (
        <div className="mt-1 flex size-8 shrink-0 items-center justify-center rounded-full bg-[#F2EDE6] text-[#6B6258] ring-1 ring-[#E8E0D6]">
          <User aria-hidden className="size-4" />
        </div>
      )}
    </div>
  );
}

export default function AiChatPage() {
  const { status, user } = useAuth();
  const [messages, setMessages] = useState<ChatMessage[]>(initialMessages);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const endRef = useRef<HTMLDivElement | null>(null);

  const roleKey = status === "authenticated" && user?.role ? user.role : "guest";
  const suggestions = suggestionsByRole[roleKey] ?? suggestionsByRole.guest;
  const roleLabel =
    roleKey === "user" ? "Buyer" : roleKey === "operator" ? "Operator" : roleKey === "admin" ? "Admin" : "Guest";

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, loading]);

  async function sendMessage(text: string) {
    const trimmed = text.trim();
    if (!trimmed || loading) return;

    setMessages((prev) => [...prev, { id: Date.now(), role: "user", text: trimmed }]);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch(`${API_URL}/api/v1/chats`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ text: trimmed }),
      });
      const body = (await res.json().catch(() => null)) as { message?: string; data?: { reply?: string } } | null;
      const reply =
        res.ok && body?.data?.reply
          ? body.data.reply
          : body?.message || "Sorry, I could not get a reply right now.";
      setMessages((prev) => [...prev, { id: Date.now() + 1, role: "assistant", text: reply }]);
    } catch {
      setMessages((prev) => [...prev, { id: Date.now() + 1, role: "assistant", text: "Could not reach the server. Please try again." }]);
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    void sendMessage(input);
  }

  return (
    <main className="brand-surface relative overflow-hidden bg-[#F7F4EE]">
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="absolute -top-24 -left-24 size-72 rounded-full bg-[#2E8B57]/10 blur-3xl" />
        <div className="absolute top-32 right-0 size-80 rounded-full bg-[#DCEB9A]/35 blur-3xl" />
      </div>

      <div className="relative mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:px-6 sm:py-14 lg:grid-cols-[340px_minmax(0,1fr)]">
        <div className="space-y-5">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full border border-[#2E8B57]/15 bg-white/70 px-3 py-1 text-xs font-semibold tracking-[0.12em] text-[#2E8B57] uppercase">
              <Sparkles aria-hidden className="size-3.5" /> AI Farm Assistant
            </p>
            <h1 className="mt-4 text-3xl font-bold tracking-tight text-[#1F3A2A] sm:text-4xl">Chat with KrishiHut</h1>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-[#3F4A3F]/75 sm:text-base">
              Your friendly guide for fresh harvests. Ask about crops, batches, and pre-ordering straight from local farmers.
            </p>
          </div>

          <Card className="relative overflow-hidden rounded-3xl border-[#DCE8D7] bg-gradient-to-b from-[#EEF7EF] to-[#F9FBF5] p-5 shadow-none">
            <div className="relative flex items-end justify-between gap-4">
              <div>
                <p className="flex items-center gap-2 text-sm font-semibold text-[#2E6B45]"><Sprout aria-hidden className="size-4" /> From farm to your home</p>
                <p className="mt-2 text-xs leading-relaxed text-[#4A5A4A]/75">Get simple answers about seasonal harvests and pre-orders.</p>
              </div>
              <Image src="/farmer-illustration.svg" alt="Bangladeshi farmer illustration" width={140} height={140} className="h-auto w-28 shrink-0 sm:w-32" />
            </div>
          </Card>

          <Card className="rounded-3xl border-[#E4DDD0] bg-white/75 p-4 shadow-none">
            <p className="flex items-center gap-2 text-xs font-semibold tracking-[0.1em] text-[#5B6A57] uppercase">
              <Leaf aria-hidden className="size-3.5 text-[#2E8B57]" /> Try asking
            </p>
            <p className="mt-2 text-xs text-[#6D7A6D]">Suggestions for: <span className="font-medium text-[#2E6B45]">{roleLabel}</span></p>
            <div className="mt-3 flex flex-col gap-2">
              {suggestions.map((s) => (
                <button key={s} type="button" onClick={() => void sendMessage(s)} disabled={loading}
                  className="rounded-2xl border border-[#E6E1D8] bg-[#FBFAF6] px-4 py-3 text-left text-sm text-[#314033] transition-colors hover:border-[#9FC9AE] hover:bg-[#F1F8F3] disabled:opacity-60">
                  {s}
                </button>
              ))}
            </div>
          </Card>
        </div>

        <Card className="flex h-[min(720px,75vh)] flex-col overflow-hidden rounded-[28px] border-[#DDE7D8] bg-white/90 py-0 shadow-[0_24px_70px_-35px_rgba(31,58,42,0.35)]">
          <div className="flex items-center gap-3 border-b border-[#E7ECE4] bg-gradient-to-r from-[#F3F9F4] to-[#FBFCF8] px-5 py-4">
            <div className="flex size-10 items-center justify-center rounded-2xl bg-[#2E8B57] text-white"><Bot aria-hidden className="size-5" /></div>
            <div>
              <p className="text-sm font-semibold text-[#1F3A2A]">KrishiHut Assistant</p>
              <p className="text-xs text-[#5E6E60]">Fresh answers, farm-friendly help</p>
            </div>
            <span className="ml-auto rounded-full bg-[#ECF7EF] px-3 py-1 text-[11px] font-medium text-[#2E7A50]">
              {loading ? "Thinking..." : "Online"}
            </span>
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto bg-[linear-gradient(180deg,#FCFDFB_0%,#F7FAF5_100%)] px-4 py-5 sm:px-6">
            {messages.map((message) => <ChatBubble key={message.id} message={message} />)}
            {loading && <p className="text-xs text-[#6D7A6D]">Assistant is typing...</p>}
            <div ref={endRef} />
          </div>

          <form onSubmit={handleSubmit} className="border-t border-[#E7ECE4] bg-white p-4 sm:p-5">
            <div className="flex items-end gap-3">
              <label htmlFor="chat-message" className="sr-only">Type your message</label>
              <Textarea
                id="chat-message"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about crops, harvest dates, or pre-orders..."
                rows={2}
                disabled={loading}
                className="min-h-[56px] resize-none rounded-2xl border-[#DCE5D8] bg-[#FBFCFA] px-4 py-3 text-[#1F3A2A] placeholder:text-[#7A877A] focus-visible:border-[#8FC5A5] focus-visible:ring-[#2E8B57]/15"
              />
              <Button type="submit" disabled={loading} className="h-[56px] gap-2 rounded-2xl bg-[#2E8B57] px-5 text-white hover:bg-[#256F46]">
                <Send aria-hidden className="size-4" /> {loading ? "Sending..." : "Send"}
              </Button>
            </div>
            <p className="mt-2 text-[11px] text-[#6D7A6D]">Replies are role-based ({roleLabel}) and generated from the server.</p>
          </form>
        </Card>
      </div>
    </main>
  );
}
