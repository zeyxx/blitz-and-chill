"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useTranslations } from "next-intl";
import type { ChatMessage, PieceColor } from "@blitzchill/shared";
import type { TypedSocket } from "@/lib/socket";

interface ChatPanelProps {
  socket: TypedSocket | null;
  playerColor: PieceColor | null;
}

export default function ChatPanel({ socket, playerColor }: ChatPanelProps) {
  const t = useTranslations("chat");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!socket) return;

    const handler = (msg: ChatMessage) => {
      setMessages((prev) => [...prev, msg]);
    };

    socket.on("game:chat:message", handler);
    return () => {
      socket.off("game:chat:message", handler);
    };
  }, [socket]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const send = useCallback(() => {
    const text = input.trim();
    if (!text || !socket) return;
    socket.emit("game:chat:send", { text });
    setInput("");
  }, [input, socket]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        send();
      }
    },
    [send]
  );

  return (
    <div className="bg-card rounded-xl border border-card-border flex flex-col h-64">
      <div className="px-3 py-2 border-b border-card-border text-sm font-medium text-foreground">
        {t("title")}
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-2 space-y-1 text-sm">
        {messages.length === 0 && (
          <p className="text-muted text-center text-xs mt-4">{t("empty")}</p>
        )}
        {messages.map((msg) => {
          const isMe = msg.sender === playerColor;
          return (
            <div key={msg.id} className={isMe ? "text-right" : "text-left"}>
              <span className="text-xs text-muted">{msg.username}: </span>
              <span className="text-foreground">{msg.text}</span>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      <div className="border-t border-card-border p-2 flex gap-2">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={t("placeholder")}
          maxLength={200}
          className="flex-1 bg-background rounded px-2 py-1 text-sm text-foreground border border-card-border focus:outline-none focus:ring-1 focus:ring-accent"
        />
        <button
          onClick={send}
          disabled={!input.trim()}
          className="px-3 py-1 rounded bg-accent text-white text-sm font-medium disabled:opacity-50"
        >
          {t("send")}
        </button>
      </div>
    </div>
  );
}
