# Ticket 5: home do Tokari servida pelo Worker e ligada no clinc

**Fase do plano:** 5 ([plano-borda-cloudflare.md](plano-borda-cloudflare.md))
**Status:** a fazer.
**Depende de:** Ticket 3.

## Por quê

Front e API no mesmo Worker: a home chama `/api/clinc` no mesmo domínio, sem CORS, e um deploy só
publica tudo. A home do `frontend/tokari-reference/` é o chat de teste.

## Decisões (ADR)

- **Um Worker só:** static assets + Hono. `/api/*` vai pro Hono, o resto é arquivo.
- **Não mexer no bundle do Tokari.** Ele espera rodar em `/tokari/` (router e caminhos com prefixo
  fixo). O build copia a pasta pra `frontend/dist/tokari/` e o `original.html` pra
  `frontend/dist/index.html`.
- **O front pode usar `fetch`:** as regras do Ticket 4 valem só pra `backend/agent/src/`.

## Mudança no front (`frontend/tokari-reference/assets/home.js`)

1. Na função `ask`, trocar o `setTimeout` + `answerFor` por
   `fetch("/api/clinc", { method: "POST" })` mandando o histórico. `who: "me"` vira
   `role: "user"`, `who: "ai"` vira `role: "assistant"`.
2. Mostrar o `text` da resposta no balão. O componente `Rich` já faz `**negrito**` e `*itálico*`.
3. Erros viram mensagem no balão:
   - 429: "muitas perguntas, espera um minuto".
   - 400: mensagem longa demais.
   - Outros: "não consegui responder agora".
4. Apagar `REPLIES`, `FALLBACK` e `answerFor`.

## Servir pelo Worker

1. Passo de build que copia o front pra `frontend/dist/`.
2. `wrangler.jsonc`:
   ```jsonc
   "assets": {
     "directory": "../../frontend/dist",
     "not_found_handling": "single-page-application",
     "run_worker_first": ["/api/*"]
   }
   ```
3. CI: copiar o front antes do `agent / test`, porque o `@cloudflare/vitest-plugin` lê o
   `wrangler.jsonc` e o `frontend/dist` precisa existir.
4. Deploy: copiar o front → `wrangler deploy`.

## Arquivos protegidos

`wrangler.jsonc`.

## Critério de aceite

- `npm run check` passa.
- **Teste manual:** `wrangler dev`, abrir `/tokari/`, perguntar "quanto é 2 + 3?" na home, ver a
  resposta do clinc e a chamada nos logs do `agent-gateway2`.
- 429 aparece como mensagem no balão depois de 20 perguntas no mesmo minuto.

## Pendência

- Confirmar a licença do Tokari antes de qualquer deploy público.
