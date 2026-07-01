import { NextRequest, NextResponse } from "next/server";
import { getMessages } from "@/lib/services/chat";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const clientId = request.headers.get("x-client-id");
  if (!clientId) {
    return NextResponse.json({ error: "缺少 x-client-id" }, { status: 400 });
  }

  const { id: conversationId } = await params;
  const messages = await getMessages(conversationId, clientId);
  return NextResponse.json(messages);
}
