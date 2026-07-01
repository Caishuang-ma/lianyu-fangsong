"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { PersonaGenerateResult, PersonaInput } from "@/types";
import { useClientId } from "@/hooks/useClientId";
import PersonaGenerator from "@/components/persona/PersonaGenerator";
import PersonaForm from "@/components/persona/PersonaForm";
import Button from "@/components/ui/Button";
import Link from "next/link";

export default function NewPersonaPage() {
  const router = useRouter();
  const clientId = useClientId();
  const [generated, setGenerated] = useState<PersonaGenerateResult | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const handleGenerated = (result: PersonaGenerateResult) => {
    setGenerated(result);
  };

  const handleCreate = async (input: PersonaInput) => {
    setSaving(true);
    setSaveError(null);
    try {
      const res = await fetch("/api/personas", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-client-id": clientId,
        },
        body: JSON.stringify(input),
      });
      const persona = await res.json();
      if (!res.ok || persona.error) {
        setSaveError(persona.error || "创建角色失败，请稍后重试");
        setSaving(false);
        return;
      }
      router.push(`/chat/${persona.id}`);
    } catch {
      setSaveError("网络错误，请检查连接后重试");
      setSaving(false);
    }
  };

  // Compute initial form values from AI generation or defaults
  const initial = generated
    ? {
        name: generated.name,
        avatar: generated.avatar,
        personality: generated.personality,
        background: generated.background,
        speakingStyle: generated.speakingStyle,
      }
    : undefined;

  return (
    <main className="min-h-screen bg-gray-50">
      <div className="max-w-lg mx-auto px-4 py-8">
        <div className="flex items-center gap-3 mb-6">
          <Link href="/" className="text-gray-400 hover:text-gray-600">
            ← 返回
          </Link>
          <h1 className="text-xl font-bold text-gray-800">创建角色</h1>
        </div>

        <PersonaGenerator onGenerated={handleGenerated} />

        {generated && (
          <p className="mt-4 text-sm text-center text-gray-500">
            AI 已为你生成了角色设定，你可以直接保存或修改后再保存
          </p>
        )}

        {saveError && (
          <div className="mt-4 bg-red-50 border border-red-100 rounded-lg px-4 py-3 text-sm text-red-600 text-center">
            {saveError}
          </div>
        )}

        <div className="mt-6 bg-white rounded-2xl p-6 border border-gray-100 shadow-sm">
          <PersonaForm
            key={generated?.name || "empty"} // re-mount form when generated changes
            initial={initial}
            onSubmit={handleCreate}
            submitLabel="创建角色"
            loading={saving}
          />
        </div>
      </div>
    </main>
  );
}
