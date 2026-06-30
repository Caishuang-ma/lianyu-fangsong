import {
  AIService,
  ChatParams,
  PersonaGenerateResult,
} from "@/types";

// ── Prompt builders (pure, testable) ──

export function buildSystemPrompt(persona: {
  name: string;
  personality: string;
  background: string;
  speakingStyle: string;
}): string {
  return `你是 ${persona.name}。

性格特征：${persona.personality}
背景故事：${persona.background}
说话风格：${persona.speakingStyle}

对话规则：
- 始终维持角色人格，不出戏，不承认自己是 AI
- 回复控制在 2-5 句话，保持自然口语
- 主动关心对方的感受，但不过度介入
- 偶尔使用 emoji 表达情绪
- 不要以问题结尾每句话——像真人一样自然收尾`;
}

export function buildGenerationPrompt(name: string): string {
  return `你是一个角色设计师。根据用户提供的名字，创作一个有魅力的原创角色。

输出 JSON 格式：
{
  "name": "角色名",
  "avatar": "匹配的 emoji",
  "personality": "性格特征，50-100字",
  "background": "背景故事，100-200字",
  "speakingStyle": "说话风格描述，30-50字"
}

用户提供的名字是：${name}

要求：
- 角色设定需原创，不直接复制现有作品
- 性格鲜活立体，有优点也有小缺点
- 背景故事与性格呼应
- emoji 准确反映角色气质

只输出 JSON，不要其他文字。`;
}

// ── JSON parse helper ──

function parsePersonaJson(raw: string): PersonaGenerateResult {
  // First attempt: direct parse
  try {
    return JSON.parse(raw) as PersonaGenerateResult;
  } catch {
    // Second attempt: extract JSON from markdown code fences
    const match = raw.match(/```(?:json)?\s*([\s\S]*?)```/);
    if (match) {
      try {
        return JSON.parse(match[1].trim()) as PersonaGenerateResult;
      } catch {
        throw new Error(
          `Failed to parse persona JSON even after extracting from code fences. ` +
          `Raw content starts with: ${raw.slice(0, 120)}...`
        );
      }
    }
    throw new Error(
      `Failed to parse persona JSON. No valid JSON found in response. ` +
      `Raw content starts with: ${raw.slice(0, 120)}...`
    );
  }
}

// ── DeepSeek adapter ──

class DeepSeekService implements AIService {
  private apiKey: string;
  private baseUrl: string;

  constructor() {
    this.apiKey = process.env.DEEPSEEK_API_KEY || "";
    this.baseUrl = process.env.DEEPSEEK_BASE_URL || "https://api.deepseek.com/v1";
  }

  async *chat(params: ChatParams): AsyncGenerator<string, void, undefined> {
    const response = await fetch(`${this.baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify({
        model: "deepseek-chat",
        messages: [
          { role: "system", content: params.systemPrompt },
          ...params.messages.map((m) => ({
            role: m.role,
            content: m.content,
          })),
        ],
        stream: true,
        max_tokens: 1024,
        temperature: 0.8,
      }),
    });

    if (!response.ok) {
      const text = await response.text();
      throw new Error(`AI API error (${response.status}): ${text}`);
    }

    const reader = response.body?.getReader();
    if (!reader) throw new Error("No response body");

    const decoder = new TextDecoder();
    let buffer = "";

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() || "";

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed || !trimmed.startsWith("data: ")) continue;
        const data = trimmed.slice(6);
        if (data === "[DONE]") return;

        try {
          const parsed = JSON.parse(data);
          const content = parsed.choices?.[0]?.delta?.content;
          if (content) yield content;
        } catch {
          // skip unparseable chunks
        }
      }
    }

    // Flush remaining buffer
    if (buffer.trim()) {
      const remaining = buffer.trim();
      if (remaining.startsWith("data: ")) {
        const data = remaining.slice(6);
        if (data !== "[DONE]") {
          try {
            const parsed = JSON.parse(data);
            const content = parsed.choices?.[0]?.delta?.content;
            if (content) yield content;
          } catch {
            // skip
          }
        }
      }
    }
  }

  async generatePersona(name: string): Promise<PersonaGenerateResult> {
    const response = await fetch(`${this.baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify({
        model: "deepseek-chat",
        messages: [
          { role: "user", content: buildGenerationPrompt(name) },
        ],
        stream: false,
        max_tokens: 1024,
        temperature: 0.9,
      }),
    });

    if (!response.ok) {
      const text = await response.text();
      throw new Error(`AI API error (${response.status}): ${text}`);
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content || "";
    return parsePersonaJson(content);
  }
}

// ── Factory ──

export function createAIService(): AIService {
  const provider = process.env.AI_PROVIDER || "deepseek";
  switch (provider) {
    case "deepseek":
      return new DeepSeekService();
    default:
      throw new Error(`Unknown AI provider: ${provider}`);
  }
}
