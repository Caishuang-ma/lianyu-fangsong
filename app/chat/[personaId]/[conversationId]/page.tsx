"use client";

import { useState, useEffect, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { Persona, Conversation, Message } from "@/types";
import { useClientId } from "@/hooks/useClientId";
import { useStreamingChat } from "@/hooks/useStreamingChat";
import ChatWindow from "@/components/chat/ChatWindow";
import Link from "next/link";

export default function ConversationChatPage() {
  const params = useParams();
  const router = useRouter();
  const clientId = useClientId();
  const personaId = params.personaId as string;
  const conversationId = params.conversationId as string;

  const [persona, setPersona] = useState<Persona | null>(null);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);

  const {
    messages,
    sendMessage,
    isStreaming,
    error,
    loadHistory,
  } = useStreamingChat({ conversationId });

  // Fetch persona info
  useEffect(() => {
    if (!clientId) return;
    fetch(`/api/personas/${personaId}`, {
      headers: { "x-client-id": clientId },
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.error) {
          router.push("/");
        } else {
          setPersona(data);
        }
      });
  }, [clientId, personaId, router]);

  // Fetch conversations for sidebar
  useEffect(() => {
    if (!clientId) return;
    fetch(`/api/conversations?personaId=${personaId}`, {
      headers: { "x-client-id": clientId },
    })
      .then((res) => res.json())
      .then((data) => {
        setConversations(Array.isArray(data) ? data : []);
      });
  }, [clientId, personaId]);

  // Load message history for this conversation
  useEffect(() => {
    if (!clientId) return;
    fetch(`/api/conversations/${conversationId}/messages`, {
      headers: { "x-client-id": clientId },
    })
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) {
          loadHistory(data);
        }
        setLoading(false);
      });
  }, [clientId, conversationId, loadHistory]);

  const handleNewConversation = useCallback(async () => {
    try {
      const res = await fetch("/api/conversations", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-client-id": clientId,
        },
        body: JSON.stringify({ personaId }),
      });
      const conv = await res.json();
      if (!res.ok || conv.error || !conv.id) {
        alert(conv.error || "创建对话失败，请稍后重试");
        return;
      }
      router.push(`/chat/${personaId}/${conv.id}`);
    } catch {
      alert("网络错误，请检查连接后重试");
    }
  }, [clientId, personaId, router]);

  const handleDeleteConversation = useCallback(
    async (id: string) => {
      if (!confirm("删除这个对话？")) return;
      await fetch(`/api/conversations/${id}`, {
        method: "DELETE",
        headers: { "x-client-id": clientId },
      });
      setConversations((prev) => prev.filter((c) => c.id !== id));
      if (id === conversationId) {
        // Go back to persona page which will create a new one
        router.push(`/chat/${personaId}`);
      }
    },
    [clientId, conversationId, personaId, router]
  );

  if (loading) {
    return (
      <div className="h-screen flex items-center justify-center bg-gray-50">
        <p className="text-gray-400">加载中...</p>
      </div>
    );
  }

  if (!persona) return null;

  return (
    <div className="h-screen flex bg-gray-50">
      {/* Sidebar */}
      <div className="hidden md:flex w-64 bg-white border-r border-gray-100 flex-col">
        <div className="px-4 py-4 border-b border-gray-100">
          <Link href="/" className="text-gray-400 hover:text-gray-600 text-sm">
            ← 返回角色列表
          </Link>
          <div className="flex items-center gap-2 mt-2">
            <span className="text-lg">{persona.avatar}</span>
            <span className="font-semibold text-gray-800 text-sm">
              {persona.name}
            </span>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          <div className="px-3 py-2">
            <button
              onClick={handleNewConversation}
              className="w-full text-left px-3 py-2 bg-primary-50 text-primary-600 rounded-lg text-sm font-medium hover:bg-primary-100 transition-colors"
            >
              ＋ 新对话
            </button>
          </div>

          <div className="px-3 py-1">
            {conversations.map((conv) => (
              <div key={conv.id} className="group relative">
                <Link
                  href={`/chat/${personaId}/${conv.id}`}
                  className={`block px-3 py-2 rounded-lg text-sm mb-0.5 transition-colors
                    ${
                      conv.id === conversationId
                        ? "bg-gray-100 text-gray-800 font-medium"
                        : "text-gray-600 hover:bg-gray-50"
                    }`}
                >
                  <span className="line-clamp-1">{conv.title}</span>
                </Link>
                <button
                  onClick={() => handleDeleteConversation(conv.id)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 p-1 text-gray-400 hover:text-red-500 text-xs transition-all"
                >
                  🗑️
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Main chat area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top bar (mobile) */}
        <div className="md:hidden bg-white border-b border-gray-100 px-4 py-3 flex items-center gap-3">
          <Link href="/" className="text-gray-400 hover:text-gray-600">
            ←
          </Link>
          <span className="text-lg">{persona.avatar}</span>
          <span className="font-semibold text-gray-800 text-sm">
            {persona.name}
          </span>
          <button
            onClick={handleNewConversation}
            className="ml-auto text-primary-500 text-sm font-medium"
          >
            ＋ 新对话
          </button>
        </div>

        {/* Error banner */}
        {error && (
          <div className="bg-red-50 border-b border-red-100 px-4 py-2 text-sm text-red-600 text-center">
            {error}
          </div>
        )}

        {/* Chat messages */}
        <ChatWindow
          persona={persona}
          messages={messages}
          onSend={sendMessage}
          isStreaming={isStreaming}
        />
      </div>
    </div>
  );
}
