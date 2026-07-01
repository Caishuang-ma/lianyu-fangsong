import { NextRequest, NextResponse } from "next/server";
import { getPersonas, createPersona } from "@/lib/services/persona";

export async function GET(request: NextRequest) {
  const clientId = request.headers.get("x-client-id");
  if (!clientId) {
    return NextResponse.json({ error: "缺少 x-client-id" }, { status: 400 });
  }

  const personas = await getPersonas(clientId);
  return NextResponse.json(personas);
}

export async function POST(request: NextRequest) {
  const clientId = request.headers.get("x-client-id");
  if (!clientId) {
    return NextResponse.json({ error: "缺少 x-client-id" }, { status: 400 });
  }

  const body = await request.json();
  const { name, avatar, personality, background, speakingStyle } = body;

  if (!name || !avatar) {
    return NextResponse.json({ error: "name 和 avatar 为必填字段" }, { status: 400 });
  }

  const persona = await createPersona(clientId, {
    name,
    avatar: avatar || "💭",
    personality: personality || "",
    background: background || "",
    speakingStyle: speakingStyle || "",
  });

  return NextResponse.json(persona, { status: 201 });
}
