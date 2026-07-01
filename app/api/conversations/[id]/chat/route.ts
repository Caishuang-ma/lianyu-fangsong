import { NextRequest } from "next/server";
import { streamChat } from "@/lib/services/chat";

export const runtime = "nodejs";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const clientId = request.headers.get("x-client-id");
  if (!clientId) {
    return new Response(JSON.stringify({ error: "缺少 x-client-id" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  const { id: conversationId } = await params;
  const body = await request.json();
  const { content } = body;

  if (!content || typeof content !== "string") {
    return new Response(JSON.stringify({ error: "消息不能为空" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      try {
        for await (const token of streamChat(conversationId, clientId, {
          content,
        })) {
          const chunk = `data: ${JSON.stringify({ token })}\n\n`;
          controller.enqueue(encoder.encode(chunk));
        }
        controller.enqueue(encoder.encode("data: [DONE]\n\n"));
      } catch (error) {
        const errMsg =
          error instanceof Error ? error.message : "Unknown error";
        controller.enqueue(
          encoder.encode(`data: ${JSON.stringify({ error: errMsg })}\n\n`)
        );
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    },
  });
}
