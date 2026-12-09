import { env } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import { criarAtendente } from "../../src/agents/atendente.ts";
import { criarModeloGemini } from "../../src/core/models/gemini.ts";

const TIMEOUT_POR_TENTATIVA_MS = 30_000;
const TENTATIVAS = 3;

type Atendente = ReturnType<typeof criarAtendente>;

async function gerarComRetry(
  agent: Atendente,
  prompt: string,
  tentativasRestantes: number,
): ReturnType<Atendente["generate"]> {
  try {
    return await agent.generate({
      prompt,
      timeout: { totalMs: TIMEOUT_POR_TENTATIVA_MS },
    });
  } catch (error) {
    if (tentativasRestantes <= 1) {
      throw error;
    }
    return gerarComRetry(agent, prompt, tentativasRestantes - 1);
  }
}

describe("atendente com gemini", () => {
  it("usa a tool somar para responder uma conta", async () => {
    const agent = criarAtendente(
      criarModeloGemini(env.GOOGLE_GENERATIVE_AI_API_KEY),
    );

    const result = await gerarComRetry(
      agent,
      "Quanto é 1234 + 4321?",
      TENTATIVAS,
    );

    const toolResults = result.steps.flatMap((step) => step.toolResults);

    expect(toolResults[0]?.output).toStrictEqual({ resultado: 5555 });
    expect(result.text).toContain("5555");
  });
});
