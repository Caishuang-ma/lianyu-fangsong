"use client";

import { useState } from "react";
import { PersonaInput } from "@/types";
import { Input, Textarea } from "@/components/ui/Input";
import Button from "@/components/ui/Button";

interface PersonaFormProps {
  initial?: PersonaInput;
  onSubmit: (data: PersonaInput) => Promise<void>;
  submitLabel?: string;
  loading?: boolean;
}

export default function PersonaForm({
  initial,
  onSubmit,
  submitLabel = "保存",
  loading = false,
}: PersonaFormProps) {
  const [form, setForm] = useState<PersonaInput>(
    initial || {
      name: "",
      avatar: "💭",
      personality: "",
      background: "",
      speakingStyle: "",
    }
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSubmit(form);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="flex gap-4">
        <div className="flex-1">
          <Input
            label="角色名称"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="给他一个名字..."
            required
          />
        </div>
        <div className="w-20">
          <label className="text-sm font-medium text-gray-600 block mb-1">
            头像
          </label>
          <input
            type="text"
            value={form.avatar}
            onChange={(e) => setForm({ ...form, avatar: e.target.value })}
            className="w-full px-3 py-2 border border-gray-200 rounded-lg text-center text-2xl
              focus:outline-none focus:ring-2 focus:ring-primary-300"
            maxLength={4}
          />
        </div>
      </div>

      <Textarea
        label="性格特征"
        value={form.personality}
        onChange={(e) => setForm({ ...form, personality: e.target.value })}
        placeholder="描述他的性格特点、优缺点..."
        rows={3}
      />

      <Textarea
        label="背景故事"
        value={form.background}
        onChange={(e) => setForm({ ...form, background: e.target.value })}
        placeholder="他的经历、职业、生活环境..."
        rows={4}
      />

      <Textarea
        label="说话风格"
        value={form.speakingStyle}
        onChange={(e) => setForm({ ...form, speakingStyle: e.target.value })}
        placeholder="用词习惯、语气、口头禅..."
        rows={2}
      />

      <div className="flex gap-3 pt-2">
        <Button type="submit" loading={loading} className="flex-1">
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
