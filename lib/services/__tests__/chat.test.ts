import { describe, it, expect, beforeEach } from "vitest";
import { prisma } from "@/lib/db";
import {
  createConversation,
  getConversations,
  deleteConversation,
  getMessages,
} from "../chat";
import { createPersona } from "../persona";

const CLIENT_ID = "test-chat-client";

beforeEach(async () => {
  await prisma.message.deleteMany({ where: { persona: { clientId: CLIENT_ID } } });
  await prisma.conversation.deleteMany({ where: { clientId: CLIENT_ID } });
  await prisma.persona.deleteMany({ where: { clientId: CLIENT_ID } });
});

describe("ChatService", () => {
  it("creates a conversation for a persona", async () => {
    const persona = await createPersona(CLIENT_ID, {
      name: "黎深", avatar: "🔬", personality: "冷静",
      background: "科学家", speakingStyle: "精准",
    });

    const conv = await createConversation(CLIENT_ID, persona.id);
    expect(conv.id).toBeDefined();
    expect(conv.personaId).toBe(persona.id);
    expect(conv.title).toBe("新对话");
  });

  it("lists conversations for a persona", async () => {
    const persona = await createPersona(CLIENT_ID, {
      name: "黎深", avatar: "🔬", personality: "冷静",
      background: "科学家", speakingStyle: "精准",
    });

    await createConversation(CLIENT_ID, persona.id);
    await createConversation(CLIENT_ID, persona.id);

    const convs = await getConversations(CLIENT_ID, persona.id);
    expect(convs.length).toBe(2);
  });

  it("deletes a conversation", async () => {
    const persona = await createPersona(CLIENT_ID, {
      name: "黎深", avatar: "🔬", personality: "冷静",
      background: "科学家", speakingStyle: "精准",
    });
    const conv = await createConversation(CLIENT_ID, persona.id);

    await deleteConversation(conv.id, CLIENT_ID);
    const convs = await getConversations(CLIENT_ID, persona.id);
    expect(convs.length).toBe(0);
  });

  it("returns empty messages for new conversation", async () => {
    const persona = await createPersona(CLIENT_ID, {
      name: "黎深", avatar: "🔬", personality: "冷静",
      background: "科学家", speakingStyle: "精准",
    });
    const conv = await createConversation(CLIENT_ID, persona.id);

    const messages = await getMessages(conv.id, CLIENT_ID);
    expect(messages.length).toBe(0);
  });
});
