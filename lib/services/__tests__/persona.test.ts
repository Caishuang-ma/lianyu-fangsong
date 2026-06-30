import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { prisma } from "@/lib/db";
import {
  createPersona,
  getPersonas,
  getPersona,
  updatePersona,
  deletePersona,
} from "../persona";

const CLIENT_ID = "test-client-001";

beforeEach(async () => {
  // Clean test data
  await prisma.message.deleteMany({ where: { persona: { clientId: CLIENT_ID } } });
  await prisma.conversation.deleteMany({ where: { clientId: CLIENT_ID } });
  await prisma.persona.deleteMany({ where: { clientId: CLIENT_ID } });
});

describe("PersonaService", () => {
  it("creates a persona and returns it with all fields", async () => {
    const persona = await createPersona(CLIENT_ID, {
      name: "黎深",
      avatar: "🔬",
      personality: "冷静理性",
      background: "青年科学家",
      speakingStyle: "用词精准",
    });

    expect(persona.id).toBeDefined();
    expect(persona.name).toBe("黎深");
    expect(persona.avatar).toBe("🔬");
    expect(persona.clientId).toBe(CLIENT_ID);
  });

  it("lists only personas for the given clientId", async () => {
    await createPersona(CLIENT_ID, {
      name: "黎深", avatar: "🔬", personality: "冷静",
      background: "科学家", speakingStyle: "精准",
    });
    await createPersona("other-client", {
      name: "其他人", avatar: "😀", personality: "开朗",
      background: "未知", speakingStyle: "随意",
    });

    const personas = await getPersonas(CLIENT_ID);
    expect(personas.length).toBe(1);
    expect(personas[0].name).toBe("黎深");
  });

  it("gets a single persona by id", async () => {
    const created = await createPersona(CLIENT_ID, {
      name: "黎深", avatar: "🔬", personality: "冷静",
      background: "科学家", speakingStyle: "精准",
    });

    const found = await getPersona(created.id, CLIENT_ID);
    expect(found).not.toBeNull();
    expect(found!.name).toBe("黎深");
  });

  it("returns null for wrong clientId", async () => {
    const created = await createPersona(CLIENT_ID, {
      name: "黎深", avatar: "🔬", personality: "冷静",
      background: "科学家", speakingStyle: "精准",
    });

    const found = await getPersona(created.id, "wrong-client");
    expect(found).toBeNull();
  });

  it("updates a persona", async () => {
    const created = await createPersona(CLIENT_ID, {
      name: "黎深", avatar: "🔬", personality: "冷静",
      background: "科学家", speakingStyle: "精准",
    });

    const updated = await updatePersona(created.id, CLIENT_ID, {
      name: "黎深改", avatar: "🧪", personality: "更温柔",
      background: "科学家", speakingStyle: "温和",
    });

    expect(updated.name).toBe("黎深改");
    expect(updated.avatar).toBe("🧪");
  });

  it("deletes a persona", async () => {
    const created = await createPersona(CLIENT_ID, {
      name: "黎深", avatar: "🔬", personality: "冷静",
      background: "科学家", speakingStyle: "精准",
    });

    await deletePersona(created.id, CLIENT_ID);
    const found = await getPersona(created.id, CLIENT_ID);
    expect(found).toBeNull();
  });
});
