"use client";

import { useEffect, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import { useClientId } from "@/hooks/useClientId";

export default function ChatPersonaPage() {
  const params = useParams();
  const router = useRouter();
  const clientId = useClientId();
  const personaId = params.personaId as string;
  const creatingRef = useRef(false);

  useEffect(() => {
    if (!clientId || creatingRef.current) return;
    creatingRef.current = true;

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
          router.replace(`/chat/${personaId}/${conv.id}`);
        }
      });
  }, [clientId, personaId, router]);

  return (
    <div className="h-screen flex items-center justify-center bg-gray-50">
      <p className="text-gray-400">加载中...</p>
    </div>
  );
}
