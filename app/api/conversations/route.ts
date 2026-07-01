import { NextRequest, NextResponse } from "next/server";
import { getConversations, createConversation } from "@/lib/services/chat";

function getClientId(request: NextRequest): string | null {
  return request.headers.get("x-client-id");
}

export async function GET(request: NextRequest) {
  const clientId = getClientId(request);
  if (!clientId) {
    return NextResponse.json({ error: "缺少 x-client-id" }, { status: 400 });
  }

  const personaId = request.nextUrl.searchParams.get("personaId");
  if (!personaId) {
    return NextResponse.json({ error: "缺少 personaId 参数" }, { status: 400 });
  }

  const conversations = await getConversations(clientId, personaId);
  return NextResponse.json(conversations);
}

export async function POST(request: NextRequest) {
  const clientId = getClientId(request);
  if (!clientId) {
    return NextResponse.json({ error: "缺少 x-client-id" }, { status: 400 });
  }

  const body = await request.json();
  const { personaId } = body;

  if (!personaId) {
    return NextResponse.json({ error: "缺少 personaId" }, { status: 400 });
  }

  const conversation = await createConversation(clientId, personaId);
  return NextResponse.json(conversation, { status: 201 });
}
