"use client";

import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import { Persona, PersonaInput } from "@/types";
import { useClientId } from "@/hooks/useClientId";
import PersonaForm from "@/components/persona/PersonaForm";
import Link from "next/link";

export default function EditPersonaPage() {
  const router = useRouter();
  const params = useParams();
  const clientId = useClientId();
  const [persona, setPersona] = useState<Persona | null>(null);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!clientId) return;
    fetch(`/api/personas/${params.id}`, {
      headers: { "x-client-id": clientId },
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.error) {
          router.push("/");
        } else {
          setPersona(data);
        }
      })
      .finally(() => setLoading(false));
  }, [clientId, params.id, router]);

  const handleUpdate = async (input: PersonaInput) => {
    setSaving(true);
    await fetch(`/api/personas/${params.id}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        "x-client-id": clientId,
      },
      body: JSON.stringify(input),
    });
    router.push("/");
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <p className="text-gray-400">加载中...</p>
      </div>
    );
  }

  if (!persona) return null;

  const initial: PersonaInput = {
    name: persona.name,
    avatar: persona.avatar,
    personality: persona.personality,
    background: persona.background,
    speakingStyle: persona.speakingStyle,
  };

  return (
    <main className="min-h-screen bg-gray-50">
      <div className="max-w-lg mx-auto px-4 py-8">
        <div className="flex items-center gap-3 mb-6">
          <Link href="/" className="text-gray-400 hover:text-gray-600">
            ← 返回
          </Link>
          <h1 className="text-xl font-bold text-gray-800">编辑角色</h1>
        </div>

        <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm">
          <PersonaForm
            initial={initial}
            onSubmit={handleUpdate}
            submitLabel="保存修改"
            loading={saving}
          />
        </div>
      </div>
    </main>
  );
}
