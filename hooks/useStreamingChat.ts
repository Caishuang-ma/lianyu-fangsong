"use client";

import { useState, useCallback, useRef } from "react";
import { Message } from "@/types";
import { getClientIdSync } from "./useClientId";

interface UseStreamingChatOptions {
  conversationId: string;
  onToken?: (token: string) => void;
}

interface UseStreamingChatReturn {
  messages: Message[];
  sendMessage: (content: string) => Promise<void>;
  isStreaming: boolean;
  error: string | null;
  loadHistory: (messages: Message[]) => void;
}

export function useStreamingChat(
  options: UseStreamingChatOptions
): UseStreamingChatReturn {
  const { conversationId } = options;
  const [messages, setMessages] = useState<Message[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const loadHistory = useCallback((history: Message[]) => {
    setMessages(history);
  }, []);

  const sendMessage = useCallback(
    async (content: string) => {
      if (!content.trim() || isStreaming) return;

      setError(null);
      setIsStreaming(true);

      // Optimistically add user message
      const userMsg: Message = {
        id: `temp-${Date.now()}`,
        personaId: "",
        conversationId,
        role: "user",
        content,
        createdAt: new Date().toISOString(),
      };

      // Placeholder for streaming assistant message
      const asstMsg: Message = {
        id: `temp-asst-${Date.now()}`,
        personaId: "",
        conversationId,
        role: "assistant",
        content: "",
        createdAt: new Date().toISOString(),
      };

      setMessages((prev) => [...prev, userMsg, asstMsg]);

      try {
        const response = await fetch(
          `/api/conversations/${conversationId}/chat`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "x-client-id": getClientIdSync(),
            },
            body: JSON.stringify({ content }),
          }
        );

        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }

        const reader = response.body?.getReader();
        if (!reader) throw new Error("No response body");

        const decoder = new TextDecoder();
        let fullContent = "";
        let buffer = "";

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() || "";

          for (const line of lines) {
            const trimmed = line.trim();
            if (!trimmed || !trimmed.startsWith("data: ")) continue;
            const data = trimmed.slice(6);
            if (data === "[DONE]") continue;

            try {
              const parsed = JSON.parse(data);
              if (parsed.error) {
                throw new Error(parsed.error);
              }
              if (parsed.token) {
                fullContent += parsed.token;
                setMessages((prev) => {
                  const updated = [...prev];
                  const last = updated[updated.length - 1];
                  if (last && last.role === "assistant") {
                    updated[updated.length - 1] = {
                      ...last,
                      content: fullContent,
                    };
                  }
                  return updated;
                });
              }
            } catch {
              // skip unparseable chunks
            }
          }
        }
      } catch (err) {
        const errMsg =
          err instanceof Error ? err.message : "发送失败";
        setError(errMsg);
        // Remove the failed assistant placeholder
        setMessages((prev) =>
          prev.filter((m) => m.id !== asstMsg.id)
        );
      } finally {
        setIsStreaming(false);
      }
    },
    [conversationId, isStreaming]
  );

  return { messages, sendMessage, isStreaming, error, loadHistory };
}
