# Ticket 3: rota `POST /api/clinc`

**Fase do plano:** 3 ([plano-borda-cloudflare.md](plano-borda-cloudflare.md))
**Status:** a fazer. Testes travados ainda não escritos.
**Depende de:** Tickets 1 e 2.

## Por quê

A home do site precisa de uma porta de entrada no Worker pra conversar com o clinc. Essa porta
tem que barrar abuso (limite por IP) e entrada inválida antes de gastar token.

## Decisões (ADR)

- **Rota:** `POST /api/clinc`, num Hono com basePath `/api`. O `/health` vira `/api/health`.
- **Resposta:** JSON `{ text }`.
- **Rate limit por IP:** binding de Rate Limiting do Workers, **20 requisições por minuto**, chave
  no header `cf-connecting-ip`. Roda antes do zod e do agente. Acima do limite: **429**.
- **Gateway com limite próprio:** 15 por minuto (global). Se o gateway recusar por limite, a rota
  também responde **429**, pro front mostrar "muitas mensagens".
- **Validação com zod `safeParse` direto no handler.** Sem `@hono/zod-validator`.
- **Schemas em `src/core/guards/clinc/`**, dentro da área do clinc no dependency-cruiser:
  1. `clincRequestSchema`: `messages` é uma lista de `{ role: "user" | "assistant", content: string }`,
     no máximo 20 mensagens e 2.000 caracteres cada. `role: "system"` é recusado (ninguém troca as
     instruções do clinc). Falhou: **400** com `{ error }`, sem chamar o agente.
  2. `envSchema`: `AI_GATEWAY_ID` presente e não vazio, binding `AI` existe. Falhou: **500** com erro
     genérico, sem citar qual variável falta.
  3. `clincResponseSchema`: `{ text: string }`.
- **O modelo é criado por request** a partir do `env`, com `criarModelo` (Ticket 1).
- O handler só traduz HTTP pra `criarClinc`. Sem lógica de negócio na rota.

## Testes travados (TDD)

`tests/unit/index.test.ts`, com `MockLanguageModelV4`:

1. `POST /api/clinc` com `messages` válido: 200 e `{ text }`.
2. Sem `messages`, `messages` vazio, `content` não string ou `role: "system"`: 400.
3. Mais de 20 mensagens ou mais de 2.000 caracteres: 400.
4. Body que não é JSON: 400.
5. `GET /api/clinc`: 404 ou 405.
6. `env` sem uma das variáveis: 500, e o corpo não cita o nome dela.
7. 21ª request do mesmo IP no mesmo minuto: 429.
8. Gateway recusa por limite: 429.
9. `GET /api/health`: 200 `{ status: "ok" }`.

## Implementação

1. `src/index.ts`: `new Hono<{ Bindings: Env }>()`, basePath `/api`, `GET /health`, `POST /clinc`.
2. `src/core/guards/clinc/`: os três schemas.
3. `wrangler.jsonc`:
   ```jsonc
   "ratelimits": [
     { "name": "CLINC_RATE_LIMIT", "namespace_id": "1001", "simple": { "limit": 20, "period": 60 } }
   ]
   ```
4. `npm run types`.
5. `QUALITY_GATES.md`: trocar `/atendente` e `/clinc` por `/api/clinc`.

## Arquivos protegidos

`tests/unit/index.test.ts`, `wrangler.jsonc`, `worker-configuration.d.ts`.

## Critério de aceite

- `npm run check` passa.
- `wrangler dev` + `curl -X POST /api/clinc` com "Quanto é 2 + 3?" responde `{ text }` com 5, e a
  chamada aparece nos logs do gateway.
