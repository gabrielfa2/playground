import { ToolLoopAgent } from "ai";
import type { LanguageModel } from "ai";
import { atendenteTools } from "../core/tools/tools.ts";

const ATENDENTE_INSTRUCTIONS =
  "Você é um atendente. Use a tool somar para fazer contas.";

export function criarAtendente(
  model: LanguageModel,
): ToolLoopAgent<never, typeof atendenteTools> {
  return new ToolLoopAgent({
    model,
    instructions: ATENDENTE_INSTRUCTIONS,
    tools: atendenteTools,
  });
}
