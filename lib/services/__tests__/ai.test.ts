import { describe, it, expect } from "vitest";
import { buildSystemPrompt, buildGenerationPrompt } from "../ai";

// We test the prompt-building helpers and the interface contract.
// Actual API calls are mocked since they require a real API key.

describe("AI Service", () => {
  it("builds chat system prompt from persona fields", () => {
    const persona = {
      name: "黎深",
      personality: "冷静理性",
      background: "青年科学家",
      speakingStyle: "用词精准",
    };
    const prompt = buildSystemPrompt(persona);
    expect(prompt).toContain("黎深");
    expect(prompt).toContain("冷静理性");
    expect(prompt).toContain("青年科学家");
    expect(prompt).toContain("用词精准");
    expect(prompt).toContain("不出戏");
  });

  it("builds persona generation prompt with name", () => {
    const prompt = buildGenerationPrompt("黎深");
    expect(prompt).toContain("黎深");
    expect(prompt).toContain("JSON");
    expect(prompt).toContain("personality");
    expect(prompt).toContain("background");
    expect(prompt).toContain("speakingStyle");
  });
});
