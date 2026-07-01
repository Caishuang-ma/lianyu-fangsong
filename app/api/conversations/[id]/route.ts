import { NextRequest, NextResponse } from "next/server";
import { deleteConversation } from "@/lib/services/chat";

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const clientId = request.headers.get("x-client-id");
  if (!clientId) {
    return NextResponse.json({ error: "缺少 x-client-id" }, { status: 400 });
  }

  const { id } = await params;
  await deleteConversation(id, clientId);
  return NextResponse.json({ ok: true });
}
