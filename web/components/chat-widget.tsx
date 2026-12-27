"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { MessageCircle, X } from "lucide-react";

import { AiChatPanel } from "@/components/ai-chat-panel";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function ChatWidget() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  // The /ai page already shows the full chatbot interface.
  if (pathname === "/ai") return null;

  return (
    <div className="fixed right-4 bottom-4 z-50 sm:right-6 sm:bottom-6">
      {open && (
        <div
          className={cn(
            "mb-3 h-[min(70vh,640px)] w-[min(calc(100vw-2rem),420px)] overflow-hidden rounded-[28px] shadow-[0_24px_70px_-20px_rgba(31,58,42,0.45)]",
            "sm:w-[420px]"
          )}
        >
          <AiChatPanel compact />
        </div>
      )}

      <Button
        type="button"
        aria-label={open ? "Close AI chat" : "Open AI chat"}
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="ml-auto flex size-14 rounded-full bg-[#2E8B57] text-white shadow-lg shadow-[#2E8B57]/25 hover:bg-[#256F46]"
      >
        {open ? <X className="size-6" /> : <MessageCircle className="size-6" />}
      </Button>
    </div>
  );
}
