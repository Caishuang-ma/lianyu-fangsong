import { NextRequest, NextResponse } from "next/server";
import { generatePersona } from "@/lib/services/persona";

export async function POST(request: NextRequest) {
  const body = await request.json();
  const { name } = body;

  if (!name || typeof name !== "string" || name.trim().length === 0) {
    return NextResponse.json({ error: "请提供角色名称" }, { status: 400 });
  }

  try {
    const result = await generatePersona(name.trim());
    return NextResponse.json(result);
  } catch (error) {
    console.error("Persona generation failed:", error);
    return NextResponse.json(
      { error: "AI 生成失败，请稍后重试" },
      { status: 500 }
    );
  }
}
