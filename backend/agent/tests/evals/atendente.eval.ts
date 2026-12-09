import { env } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import { criarAtendente } from "../../src/agents/atendente.ts";
import { criarModeloGemini } from "../../src/core/models/gemini.ts";

describe("atendente com gemini", () => {
  it("usa a tool somar para responder uma conta", async () => {
    const model = criarModeloGemini(env.GOOGLE_GENERATIVE_AI_API_KEY);

    const result = await criarAtendente(model).generate({
      prompt: "Quanto é 1234 + 4321?",
    });

    const toolResults = result.steps.flatMap((step) => step.toolResults);

    expect(toolResults[0]?.output).toStrictEqual({ resultado: 5555 });
    expect(result.text).toContain("5555");
  });
});
