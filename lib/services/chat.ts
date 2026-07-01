import { prisma } from "@/lib/db";
import { createAIService, buildSystemPrompt } from "./ai";
import { Conversation, Message, ChatRequest } from "@/types";

const CONTEXT_ROUNDS = 20;

export async function getConversations(
  clientId: string,
  personaId: string
): Promise<Conversation[]> {
  const convs = await prisma.conversation.findMany({
    where: { clientId, personaId },
    orderBy: { updatedAt: "desc" },
  });
  return convs.map(serializeConversation);
}

export async function createConversation(
  clientId: string,
  personaId: string
): Promise<Conversation> {
  const conv = await prisma.conversation.create({
    data: { clientId, personaId, title: "新对话" },
  });
  return serializeConversation(conv);
}

export async function deleteConversation(
  id: string,
  clientId: string
): Promise<void> {
  await prisma.conversation.deleteMany({ where: { id, clientId } });
}

export async function getMessages(
  conversationId: string,
  clientId: string
): Promise<Message[]> {
  const messages = await prisma.message.findMany({
    where: { conversationId, persona: { clientId } },
    orderBy: { createdAt: "asc" },
  });
  return messages.map(serializeMessage);
}

export async function* streamChat(
  conversationId: string,
  clientId: string,
  request: ChatRequest
): AsyncGenerator<string, void, undefined> {
  // 1. Verify conversation exists and belongs to this client
  const conv = await prisma.conversation.findFirst({
    where: { id: conversationId, clientId },
    include: { persona: true },
  });

  if (!conv) {
    throw new Error("Conversation not found");
  }

  // 2. Save user message
  await prisma.message.create({
    data: {
      personaId: conv.personaId,
      conversationId,
      role: "user",
      content: request.content,
    },
  });

  // 3. Auto-set title from first user message
  if (conv.title === "新对话") {
    const title = request.content.slice(0, 20) + (request.content.length > 20 ? "…" : "");
    await prisma.conversation.update({
      where: { id: conversationId },
      data: { title },
    });
  }

  // 4. Fetch recent context
  const recentMessages = await prisma.message.findMany({
    where: { conversationId },
    orderBy: { createdAt: "desc" },
    take: CONTEXT_ROUNDS * 2, // 20 rounds = 40 messages
  });

  const contextMessages = recentMessages
    .reverse()
    .map((m) => ({ role: m.role as "user" | "assistant", content: m.content }));

  // 5. Build system prompt and stream
  const persona = conv.persona;
  const systemPrompt = buildSystemPrompt(persona);

  const ai = createAIService();
  let fullResponse = "";

  for await (const token of ai.chat({
    systemPrompt,
    messages: contextMessages,
  })) {
    fullResponse += token;
    yield token;
  }

  // 6. Save assistant response
  await prisma.message.create({
    data: {
      personaId: conv.personaId,
      conversationId,
      role: "assistant",
      content: fullResponse,
    },
  });

  // 7. Touch conversation updatedAt
  await prisma.conversation.update({
    where: { id: conversationId },
    data: { updatedAt: new Date() },
  });
}

// ── Helpers ──

function serializeConversation(c: {
  id: string;
  clientId: string;
  personaId: string;
  title: string;
  createdAt: Date;
  updatedAt: Date;
}): Conversation {
  return {
    ...c,
    createdAt: c.createdAt.toISOString(),
    updatedAt: c.updatedAt.toISOString(),
  };
}

function serializeMessage(m: {
  id: string;
  personaId: string;
  conversationId: string;
  role: string;
  content: string;
  createdAt: Date;
}): Message {
  return {
    ...m,
    role: m.role as "user" | "assistant",
    createdAt: m.createdAt.toISOString(),
  };
}
