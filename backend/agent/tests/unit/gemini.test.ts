import { describe, expect, it } from "vitest";
import {
  GEMINI_MODEL_ID,
  criarModeloGemini,
} from "../../src/core/models/gemini.ts";

describe("modelo gemini", () => {
  it("usa o modelo padrão do Gemini", () => {
    const model = criarModeloGemini("chave-fake");

    expect(model).toMatchObject({
      provider: "google.generative-ai",
      modelId: GEMINI_MODEL_ID,
    });
  });

  it("aceita outro modelo", () => {
    const model = criarModeloGemini("chave-fake", "gemini-3.1-pro-preview");

    expect(model).toMatchObject({ modelId: "gemini-3.1-pro-preview" });
  });
});
