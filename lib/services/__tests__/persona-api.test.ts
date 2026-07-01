import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { prisma } from "@/lib/db";

const BASE_URL = "http://localhost:3000";
const CLIENT_ID = "test-client-api-001";

// NOTE: These tests require the dev server to be running.
// Skip in CI unless the server is available.
// For quick iteration, test against the running dev server.

describe("Persona API", () => {
  it("POST /api/personas creates a persona", async () => {
    const res = await fetch(`${BASE_URL}/api/personas`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-client-id": CLIENT_ID,
      },
      body: JSON.stringify({
        name: "祁煜",
        avatar: "🎨",
        personality: "浪漫热情",
        background: "流浪画家",
        speakingStyle: "诗意随性",
      }),
    });

    expect(res.status).toBe(201);
    const data = await res.json();
    expect(data.name).toBe("祁煜");
    expect(data.avatar).toBe("🎨");
    expect(data.id).toBeDefined();
  });

  it("GET /api/personas lists personas for client", async () => {
    const res = await fetch(`${BASE_URL}/api/personas`, {
      headers: { "x-client-id": CLIENT_ID },
    });
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(Array.isArray(data)).toBe(true);
  });

  it("returns 400 when x-client-id is missing", async () => {
    const res = await fetch(`${BASE_URL}/api/personas`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "test", avatar: "😀", personality: "x", background: "y", speakingStyle: "z" }),
    });
    expect(res.status).toBe(400);
    const data = await res.json();
    expect(data.error).toBeDefined();
  });
});
