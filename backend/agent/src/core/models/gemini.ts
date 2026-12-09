import { createGoogleGenerativeAI } from "@ai-sdk/google";
import type { LanguageModel } from "ai";

export const GEMINI_MODEL_ID = "gemini-3.5-flash";

export function criarModeloGemini(
  apiKey: string,
  modelId: string = GEMINI_MODEL_ID,
): LanguageModel {
  return createGoogleGenerativeAI({ apiKey })(modelId);
}
