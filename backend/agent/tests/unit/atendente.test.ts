import { MockLanguageModelV4 } from "ai/test";
import { describe, expect, it } from "vitest";
import { criarAtendente } from "../../src/agents/atendente.ts";

const usage = {
  inputTokens: { total: 1, noCache: 1, cacheRead: 0, cacheWrite: 0 },
  outputTokens: { total: 1, text: 1, reasoning: 0 },
};

function criarModeloFake() {
  return new MockLanguageModelV4({
    doGenerate: [
      {
        content: [
          {
            type: "tool-call",
            toolCallId: "call-1",
            toolName: "somar",
            input: JSON.stringify({ a: 2, b: 3 }),
          },
        ],
        finishReason: { unified: "tool-calls", raw: undefined },
        usage,
        warnings: [],
      },
      {
        content: [{ type: "text", text: "Deu 5." }],
        finishReason: { unified: "stop", raw: undefined },
        usage,
        warnings: [],
      },
    ],
  });
}

describe("atendente", () => {
  it("chama a tool somar e responde com o resultado", async () => {
    const model = criarModeloFake();
    const agent = criarAtendente(model);

    const result = await agent.generate({ prompt: "Quanto é 2 + 3?" });

    expect(result.text).toBe("Deu 5.");
    expect(result.steps[0]?.toolResults[0]?.output).toStrictEqual({
      resultado: 5,
    });
  });

  it("envia as instruções e a tool para o modelo", async () => {
    const model = criarModeloFake();

    await criarAtendente(model).generate({ prompt: "oi" });

    const [firstCall] = model.doGenerateCalls;

    expect(firstCall?.prompt[0]).toStrictEqual({
      role: "system",
      content: "Você é um atendente. Use a tool somar para fazer contas.",
    });
    expect(firstCall?.tools?.[0]).toMatchObject({
      name: "somar",
      description: "Soma dois números e devolve o resultado.",
    });
  });
});
