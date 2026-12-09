import { tool } from "ai";
import { z } from "zod";

export const somarInput = z.object({ a: z.number(), b: z.number() });

export function somar({ a, b }: z.infer<typeof somarInput>): {
  resultado: number;
} {
  return { resultado: a + b };
}

export const somarTool = tool({
  description: "Soma dois números e devolve o resultado.",
  inputSchema: somarInput,
  execute: somar,
});
