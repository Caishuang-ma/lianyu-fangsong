"use client";

import { useState, useEffect, useCallback } from "react";
import { Persona } from "@/types";
import { useClientId } from "@/hooks/useClientId";
import PersonaCard from "@/components/persona/PersonaCard";
import Button from "@/components/ui/Button";
import Link from "next/link";

export default function HomePage() {
  const clientId = useClientId();
  const [personas, setPersonas] = useState<Persona[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchPersonas = useCallback(async () => {
    if (!clientId) return;
    setLoading(true);
    try {
      const res = await fetch("/api/personas", {
        headers: { "x-client-id": clientId },
      });
      const data = await res.json();
      setPersonas(data);
    } finally {
      setLoading(false);
    }
  }, [clientId]);

  useEffect(() => {
    fetchPersonas();
  }, [fetchPersonas]);

  const handleDelete = async (id: string) => {
    await fetch(`/api/personas/${id}`, {
      method: "DELETE",
      headers: { "x-client-id": clientId },
    });
    setPersonas((prev) => prev.filter((p) => p.id !== id));
  };

  return (
    <main className="min-h-screen bg-gray-50">
      <div className="max-w-2xl mx-auto px-4 py-8">
        <div className="text-center mb-10">
          <h1 className="text-3xl font-bold text-gray-800 mb-2">
            💫 恋语
          </h1>
          <p className="text-gray-500">
            创造属于你的陪伴者
          </p>
        </div>

        {loading ? (
          <div className="text-center text-gray-400 py-12">加载中...</div>
        ) : personas.length === 0 ? (
          <div className="text-center py-16">
            <p className="text-gray-400 mb-4">还没有角色，创建你的第一个陪伴者吧</p>
            <Link href="/persona/new">
              <Button>✨ 创建角色</Button>
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <h2 className="text-lg font-semibold text-gray-700">
                我的角色 ({personas.length})
              </h2>
              <Link href="/persona/new">
                <Button variant="secondary" size="sm">
                  ＋ 新建
                </Button>
              </Link>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {personas.map((p) => (
                <PersonaCard
                  key={p.id}
                  persona={p}
                  onDelete={handleDelete}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
