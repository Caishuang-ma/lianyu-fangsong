"use client";

import { Persona } from "@/types";
import Link from "next/link";

interface PersonaCardProps {
  persona: Persona;
  onDelete: (id: string) => void;
}

export default function PersonaCard({ persona, onDelete }: PersonaCardProps) {
  return (
    <div className="group relative bg-white rounded-2xl p-5 border border-gray-100 shadow-sm hover:shadow-md transition-shadow">
      <Link href={`/chat/${persona.id}`} className="block">
        <div className="flex items-center gap-3 mb-2">
          <span className="text-3xl">{persona.avatar}</span>
          <h3 className="font-semibold text-gray-800">{persona.name}</h3>
        </div>
        <p className="text-sm text-gray-500 line-clamp-2">
          {persona.personality || "点击开始对话"}
        </p>
      </Link>
      <div className="absolute top-3 right-3 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
        <Link
          href={`/persona/${persona.id}/edit`}
          className="p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg text-xs"
        >
          ✏️
        </Link>
        <button
          onClick={(e) => {
            e.preventDefault();
            if (confirm("确定要删除这个角色吗？相关对话也会被删除。")) {
              onDelete(persona.id);
            }
          }}
          className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg text-xs"
        >
          🗑️
        </button>
      </div>
    </div>
  );
}
