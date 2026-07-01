"use client";

import { useEffect, useRef } from "react";
import { Message, Persona } from "@/types";
import ChatMessage from "./ChatMessage";
import ChatInput from "./ChatInput";

interface ChatWindowProps {
  persona: Persona;
  messages: Message[];
  onSend: (content: string) => void;
  isStreaming: boolean;
}

export default function ChatWindow({
  persona,
  messages,
  onSend,
  isStreaming,
}: ChatWindowProps) {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  return (
    <div className="flex flex-col h-full">
      {/* Messages area */}
      <div className="flex-1 overflow-y-auto px-4 py-6">
        <div className="max-w-3xl mx-auto">
          {messages.length === 0 && (
            <div className="text-center py-16">
              <p className="text-5xl mb-4">{persona.avatar}</p>
              <p className="text-gray-500 text-sm">
                开始和 {persona.name} 对话吧
              </p>
            </div>
          )}

          {messages.map((msg) => (
            <ChatMessage
              key={msg.id}
              message={msg}
              avatar={persona.avatar}
              name={persona.name}
            />
          ))}

          <div ref={bottomRef} />
        </div>
      </div>

      {/* Input area */}
      <ChatInput onSend={onSend} disabled={isStreaming} />
    </div>
  );
}
