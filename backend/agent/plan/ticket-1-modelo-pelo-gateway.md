# Ticket 1: o modelo passa pelo AI Gateway

**Fase do plano:** 1 ([plano-borda-cloudflare.md](plano-borda-cloudflare.md))
**Status:** testes travados escritos, ainda não commitados. Implementação não começou.
**Depende de:** Nada.

## Por quê

Hoje `src/core/models/gemini.ts` chama o Google direto com a chave do `.dev.vars`. A partir daqui
toda chamada de modelo sai pelo AI Gateway, a chave fica guardada no gateway, e trocar de provedor
(Gemini hoje, Claude depois) é mudar uma linha.

## Decisões (ADR)

- **`createAI` do pacote `agents`** (`agents/models/ai-sdk`), com o binding `AI`. Descartar o uso do `ai-gateway-provider` pois está deprecated.
- No binding, a opção do gateway se chama **`id`**: `createAI({ binding: ai, id: gatewayId })`.
- **O AI SDK continua.** O `createAI` devolve um modelo v4 do AI SDK; `ToolLoopAgent`, `tool()` e `generateText` permanecem. Só o provider troca: sai o `@ai-sdk/google`.
- **Modelo pelo id do catálogo**, numa constante: `MODELO_PADRAO = "google/gemini-3.5-flash-lite"`.
- **`agents` com versão fixa** no `package.json` (é 0.x; hoje `0.35.1`).
- **Descartado:** Dynamic Routes.

## Testes travados (TDD)


## Implementação

1. `src/core/models/gemini.ts` vira `src/core/models/modelo.ts`:
   ```ts
   export const MODELO_PADRAO = "google/gemini-3.5-flash-lite";

   export function criarModelo(
     { ai, gatewayId }: { ai: Ai; gatewayId: string },
     modelId: string = MODELO_PADRAO,
   ): LanguageModel {
     return createAI({ binding: ai, id: gatewayId })(modelId);
   }
   ```
   O tipo exato do `modelId` vem dos tipos do pacote.
2. `package.json` + `package-lock.json`: adicionar `agents` (fixo), tirar `@ai-sdk/google`.
3. `wrangler.jsonc`: `"ai": { "binding": "AI" }` e `"vars": { "AI_GATEWAY_ID": "agent-gateway2" }`.
4. `npm run types` pra regenerar o `worker-configuration.d.ts`.
5. Tirar `GOOGLE_GENERATIVE_AI_API_KEY` do `.dev.vars` e do `.dev.vars.example`. As variáveis da
   Evolution ficam.

## Critério de aceite

- `npm run check` passa.
- `npm run eval` passa (o atendente usa a `somar` pelo gateway).
- A chamada aparece nos logs do `agent-gateway2`.
- Nenhuma chave de IA no Worker nem no `.dev.vars`.

## Riscos

- **O binding `AI` sempre fala com a Cloudflare de verdade**, inclusive no eval. Precisa de login noporque wrangler. Se der 403 no sbx, avisar o dev.
