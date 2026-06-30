import { prisma } from "@/lib/db";
import { createAIService } from "./ai";
import { Persona, PersonaInput, PersonaGenerateResult } from "@/types";

export async function getPersonas(clientId: string): Promise<Persona[]> {
  const personas = await prisma.persona.findMany({
    where: { clientId },
    orderBy: { createdAt: "desc" },
  });
  return personas.map(serializePersona);
}

export async function getPersona(
  id: string,
  clientId: string
): Promise<Persona | null> {
  const persona = await prisma.persona.findFirst({
    where: { id, clientId },
  });
  return persona ? serializePersona(persona) : null;
}

export async function createPersona(
  clientId: string,
  input: PersonaInput
): Promise<Persona> {
  const persona = await prisma.persona.create({
    data: {
      clientId,
      name: input.name,
      avatar: input.avatar,
      personality: input.personality,
      background: input.background,
      speakingStyle: input.speakingStyle,
    },
  });
  return serializePersona(persona);
}

export async function updatePersona(
  id: string,
  clientId: string,
  input: PersonaInput
): Promise<Persona> {
  await prisma.persona.updateMany({
    where: { id, clientId },
    data: {
      name: input.name,
      avatar: input.avatar,
      personality: input.personality,
      background: input.background,
      speakingStyle: input.speakingStyle,
    },
  });

  // updateMany doesn't return the updated record on SQLite, so fetch it
  const updated = await prisma.persona.findFirst({ where: { id, clientId } });
  if (!updated) throw new Error("Persona not found");
  return serializePersona(updated);
}

export async function deletePersona(
  id: string,
  clientId: string
): Promise<void> {
  await prisma.persona.deleteMany({ where: { id, clientId } });
}

export async function generatePersona(
  name: string
): Promise<PersonaGenerateResult> {
  const ai = createAIService();
  return ai.generatePersona(name);
}

// ── Helpers ──

function serializePersona(p: {
  id: string;
  clientId: string;
  name: string;
  avatar: string;
  personality: string;
  background: string;
  speakingStyle: string;
  createdAt: Date;
}): Persona {
  return {
    ...p,
    createdAt: p.createdAt.toISOString(),
  };
}
