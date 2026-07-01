import { NextRequest, NextResponse } from "next/server";
import { getPersona, updatePersona, deletePersona } from "@/lib/services/persona";

function getClientId(request: NextRequest): string | null {
  return request.headers.get("x-client-id");
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const clientId = getClientId(request);
  if (!clientId) {
    return NextResponse.json({ error: "缺少 x-client-id" }, { status: 400 });
  }

  const { id } = await params;
  const persona = await getPersona(id, clientId);
  if (!persona) {
    return NextResponse.json({ error: "角色不存在" }, { status: 404 });
  }

  return NextResponse.json(persona);
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const clientId = getClientId(request);
  if (!clientId) {
    return NextResponse.json({ error: "缺少 x-client-id" }, { status: 400 });
  }

  const { id } = await params;
  const body = await request.json();
  const { name, avatar, personality, background, speakingStyle } = body;

  try {
    const persona = await updatePersona(id, clientId, {
      name, avatar, personality, background, speakingStyle,
    });
    return NextResponse.json(persona);
  } catch {
    return NextResponse.json({ error: "角色不存在" }, { status: 404 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const clientId = getClientId(request);
  if (!clientId) {
    return NextResponse.json({ error: "缺少 x-client-id" }, { status: 400 });
  }

  const { id } = await params;
  await deletePersona(id, clientId);
  return NextResponse.json({ ok: true });
}
