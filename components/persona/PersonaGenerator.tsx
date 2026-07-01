"use client";

import { useState } from "react";
import { PersonaGenerateResult } from "@/types";
import { Input } from "@/components/ui/Input";
import Button from "@/components/ui/Button";

interface PersonaGeneratorProps {
  onGenerated: (result: PersonaGenerateResult) => void;
}

export default function PersonaGenerator({
  onGenerated,
}: PersonaGeneratorProps) {
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleGenerate = async () => {
    if (!name.trim()) return;
    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/personas/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim() }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "生成失败");
      }

      const result: PersonaGenerateResult = await res.json();
      onGenerated(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : "生成失败，请重试");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-gradient-to-br from-primary-50 to-pink-50 rounded-2xl p-6 border border-primary-100">
      <h3 className="text-lg font-semibold text-gray-800 mb-1">
        ✨ AI 角色生成
      </h3>
      <p className="text-sm text-gray-500 mb-4">
        输入一个名字，AI 会自动生成完整的角色人设
      </p>

      <div className="flex gap-3">
        <div className="flex-1">
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="输入名字，如：黎深..."
            onKeyDown={(e) => e.key === "Enter" && handleGenerate()}
          />
        </div>
        <Button onClick={handleGenerate} loading={loading}>
          生成
        </Button>
      </div>

      {error && (
        <p className="mt-2 text-sm text-red-500">{error}</p>
      )}
    </div>
  );
}
