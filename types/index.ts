export interface Persona {
  id: string;
  clientId: string;
  name: string;
  avatar: string;
  personality: string;
  background: string;
  speakingStyle: string;
  createdAt: string;
}

export interface PersonaInput {
  name: string;
  avatar: string;
  personality: string;
  background: string;
  speakingStyle: string;
}

export interface PersonaGenerateRequest {
  name: string;
}

export interface PersonaGenerateResult {
  name: string;
  avatar: string;
  personality: string;
  background: string;
  speakingStyle: string;
}

export interface Conversation {
  id: string;
  clientId: string;
  personaId: string;
  title: string;
  createdAt: string;
  updatedAt: string;
}

export interface Message {
  id: string;
  personaId: string;
  conversationId: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
}

export interface ChatRequest {
  content: string;
}

export interface AIService {
  chat(params: ChatParams): AsyncGenerator<string, void, undefined>;
  generatePersona(name: string): Promise<PersonaGenerateResult>;
}

export interface ChatParams {
  systemPrompt: string;
  messages: { role: "user" | "assistant"; content: string }[];
}
