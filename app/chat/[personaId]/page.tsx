"use client";

import { useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useClientId } from "@/hooks/useClientId";

export default function ChatPersonaPage() {
  const params = useParams();
  const router = useRouter();
  const clientId = useClientId();
  const personaId = params.personaId as string;
  const creatingRef = useRef(false);
  const [error, setError] = useState<string | null>(null);

  const initChat = () => {
    if (!clientId || creatingRef.current) return;
    creatingRef.current = true;
    setError(null);

    // Check for existing conversations
    fetch(`/api/conversations?personaId=${personaId}`, {
      headers: { "x-client-id": clientId },
    })
      .then((res) => res.json())
      .then(async (data) => {
        const convs = Array.isArray(data) ? data : [];
        if (convs.length > 0) {
          // Go to most recent
          router.replace(`/chat/${personaId}/${convs[0].id}`);
        } else {
          // Create a new conversation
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
            setError(conv.error || "创建对话失败，请稍后重试");
            creatingRef.current = false;
            return;
          }
          router.replace(`/chat/${personaId}/${conv.id}`);
        }
      })
      .catch(() => {
        setError("网络错误，请检查连接后重试");
        creatingRef.current = false;
      });
  };

  useEffect(() => {
    initChat();
  }, [clientId, personaId, router]);

  if (error) {
    return (
      <div className="h-screen flex flex-col items-center justify-center bg-gray-50 gap-4">
        <p className="text-red-500 text-sm">{error}</p>
        <button
          onClick={initChat}
          className="px-4 py-2 bg-primary-500 text-white rounded-lg text-sm hover:bg-primary-600 transition-colors"
        >
          重试
        </button>
      </div>
    );
  }

  return (
    <div className="h-screen flex items-center justify-center bg-gray-50">
      <p className="text-gray-400">加载中...</p>
    </div>
  );
}
