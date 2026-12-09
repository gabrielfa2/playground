# Plano: toda a comunicação do agente pela borda da Cloudflare

## Objetivo

Toda a comunicação do agente passa pela Cloudflare, nas duas direções, num Worker só:

```
            ┌──────────────── Worker (um só) ────────────────┐
Navegador ──┤  /*          → front (static assets)            │
            │  /api/*      → Hono → clinc ────────────────────┼──► AI Gateway ──► Gemini / Claude
            └────────────────────────────────────────────────┘
```

- **Agente:** o **clinc**, que é o agente da home. Ele ainda não existe e vai ser criado aqui.
- **Entrada:** só a home do frontend, que chama `/api/clinc` no mesmo domínio (sem CORS).
- **Saída:** o modelo (hoje Gemini, depois Claude) só é chamado pelo AI Gateway. Nenhuma chamada
  sai direto pro provedor, e trocar de provedor é mudar uma linha.

## Estado atual

1. `src/index.ts`: Hono com só `GET /health`.
2. `src/core/models/gemini.ts`: `createGoogleGenerativeAI({ apiKey })`, que chama o Google direto.
3. `src/agents/clinc.ts`: não existe. O `.dependency-cruiser.js` já prevê ele e o isolamento do
   atendente.
4. `wrangler.jsonc`: sem `vars`, sem `assets`.
5. `frontend/tokari-reference/`: template Tokari já buildado. A home (`assets/home.js`) é um chat com
   respostas prontas.

## Decisões

1. **Rota:** `/api/clinc`, com `assets.run_worker_first: ["/api/*"]`. Atualizar o
   `QUALITY_GATES.md`, que hoje fala em `/atendente` e `/clinc`.
2. **Chave do provedor:** guardada no AI Gateway (BYOK), hoje a do Google e depois a da
   Anthropic. O Worker não tem nenhuma chave: ele chama o gateway pelo binding `AI` e o gateway
   coloca a chave na chamada. O painel não tem o botão "Require provider credentials"; a proteção
   contra cobrança por créditos da Cloudflare é manter os créditos em $0 (hoje estão em $0.00).
3. **Resposta:** JSON.
4. **Proteção contra abuso:** binding de Rate Limiting do Workers por IP em `/api/*`, com **20
   requisições por minuto por IP**, mais o rate limit do AI Gateway, com **15 requisições por
   minuto** (limite global, somando todo mundo, configurado no dashboard na Fase 0).
5. **Validação:** **zod** com `safeParse` direto no handler em tudo que
   entra no Worker: body da request, variáveis do `env` e a resposta JSON (ver Fase 3).
6. **Integração com o AI Gateway:** `createAI` do Agents SDK (`agents/models/ai-sdk`), com o binding
   `AI`. Substitui o `ai-gateway-provider`, que está deprecated (ver Fase 1).
7. **Troca de modelo:** o modelo é um texto `provedor/modelo` do catálogo do gateway, numa constante
   só. Hoje `google/gemini-3.5-flash-lite`, depois um Claude (ex.: `anthropic/claude-sonnet-5.5`).
   Trocar de provedor é mudar essa linha e guardar a chave nova no gateway.

## Fase 0: configuração na Cloudflare (manual, fora do repo)

1. Criar o AI Gateway no dashboard `agent-gateway2` (já criado). O painel novo não tem botão de autenticação; parece já vir protegido (endpoint é a API da Cloudflare). Verificar depois: chamada sem token tem que ser recusada.
   A página diz que um gateway `default` é criado sozinho na primeira request, mas criar com nome
   próprio deixa o rate limit e a autenticação configurados desde o início.
2. Ligar o rate limit do gateway: 15 requisições por minuto (feito).
3. Guardar a chave do Google no gateway: AI Gateway → seu gateway → Provider Keys → Add API Key
   (provider Google AI Studio). (feito)
4. Tirar o `GOOGLE_GENERATIVE_AI_API_KEY` do `.dev.vars` e do `.dev.vars.example`. As variáveis da
   Evolution ficam como estão.
5. (feito: `google/gemini-3.5-flash-lite`, confirmado no catálogo) Conferir no catálogo (https://developers.cloudflare.com/ai/models/) o id exato do Gemini.

O Worker fica sem nenhum segredo de IA: nem token do gateway (o binding `AI` já chega autenticado,
ver Fase 1) nem chave do Google. Também
não usar o `wrangler auth token` que aparece no exemplo da página, porque é o token pessoal do
wrangler.

## Fase 1: saída, o modelo pelo AI Gateway

**Integração:** `createAI` do pacote `agents` (Agents SDK da Cloudflare), importado de
`agents/models/ai-sdk`.

- O exemplo da página do AI Gateway usa o `ai-gateway-provider`, mas esse pacote está
  **deprecated**. A documentação
  (https://developers.cloudflare.com/ai-gateway/integrations/vercel-ai-sdk/) manda usar o
  `createAI`, que tem o mesmo ganho: fallback entre modelos e opções do gateway.
- Usa o **binding `AI`** do Worker. Ele já chega autenticado no gateway, então não precisa de token
  nem do header `cf-aig-authorization`.
- **Modelo pelo catálogo:** o modelo é o id do catálogo (`google/gemini-3.5-flash-lite`). O gateway
  escolhe o provedor e usa a chave guardada nele. O `@ai-sdk/google` deixa de ser usado e sai do
  `package.json` (o knip acusaria a dependência sobrando).
- O `agents` é versão 0.x (hoje `0.35.1`), então pode quebrar entre versões. Fica com a versão
  fixa no `package.json`, como as outras dependências. Ele é compatível com o `ai` 7 que o projeto
  usa.

**Risco principal: chamada de ferramentas.** A documentação do AI Gateway não fala em lugar nenhum
se a tool calling funciona com ids do catálogo. Por isso o primeiro teste é exatamente esse.

- **Plano B**, se não funcionar: usar o pacote oficial de cada provedor por dentro do mesmo
  `createAI`, como `ai(createGoogleGenerativeAI({ apiKey: "cloudflare" })("gemini-3.5-flash-lite"))` e,
  depois, `ai(createAnthropic({ apiKey: "cloudflare" })("claude-..."))`. A chave continua no gateway
  (o `vendorKey` padrão tira a chave da request) e quem monta as ferramentas é o AI SDK. A troca
  continua sendo uma linha, mas cada provedor novo exige instalar o pacote dele.
- **Descartado:** Dynamic Routes (trocar o modelo pelo painel, sem deploy). Elas só aceitam o
  formato OpenAI e a documentação não fala de ferramentas nelas.

**Testes travados (escritos antes):**

- `tests/evals/atendente.eval.ts` (já existe): o agente chama a tool `somar` pelo gateway, com o
  Gemini. Esse é o teste que responde o risco principal. Ele muda pra nova assinatura, porque hoje lê
  `env.GOOGLE_GENERATIVE_AI_API_KEY`, que sai. Quando trocar pra Claude, o mesmo eval roda com o
  Claude.
- `tests/unit/modelo.test.ts` (substitui o `gemini.test.ts`): `criarModelo` recebe um binding `AI`
  falso, que registra as chamadas. Os testes conferem que:
  - a chamada passa pelo binding, com o id do gateway;
  - o modelo pedido é o `MODELO_PADRAO`, e dá pra passar outro;
  - nenhuma chave de provedor é passada pelo Worker.

**Implementação:**

- `src/core/models/gemini.ts` vira `src/core/models/modelo.ts`, sem nome de provedor:
  ```ts
  export const MODELO_PADRAO = "google/gemini-3.5-flash-lite";

  export function criarModelo({ ai, gatewayId }, modelId = MODELO_PADRAO) {
    return createAI({ binding: ai, id: gatewayId })(modelId);
  }
  ```
  No binding, a opção do gateway se chama `id`. A assinatura exata é conferida nos tipos do pacote
  na hora de escrever os testes.
- **Fallback (ganho futuro):** `createAI(...)(modelId, { fallback: ["outro/modelo"] })`. Não entra
  agora.
- `package.json`: adicionar `agents` (versão fixa) e tirar `@ai-sdk/google`. Arquivo protegido.
- `wrangler.jsonc`: binding `"ai": { "binding": "AI" }` e `vars` com `AI_GATEWAY_ID: "agent-gateway2"`, que não é
  segredo.
- Rodar `npm run types` pra regenerar o `worker-configuration.d.ts`.

**Validação:** o eval (`npm run eval`) passa e a chamada aparece nos logs do AI Gateway.

- O binding `AI` sempre fala com a Cloudflare de verdade, inclusive no `wrangler dev` e no eval.
  Precisa estar logado no wrangler. Se der 403 por causa do sbx docker, avisar ao dev.

## Fase 2: criar o agente clinc

**O que o clinc faz (versão simples, pra testar ponta a ponta):** é um agente que soma. Tem uma
tool só, a `somar`, e as instruções: "Você é o clinc. Use a tool somar para fazer contas." Depois
ele ganha o comportamento de verdade.

**Testes travados:**

- `tests/unit/clinc.test.ts`: no mesmo molde do `atendente.test.ts`, com o `MockLanguageModelV4`.
  - Quando o modelo pede a `somar` com 2 e 3, o clinc executa e responde com o resultado (5).
  - O clinc manda pro modelo as instruções dele e a tool `somar`.
- `tests/evals/clinc.eval.ts`: "Quanto é 1234 + 4321?" pelo AI Gateway; a `somar` devolve 5555 e a
  resposta contém 5555. Mesmo retry do eval do atendente.

**Implementação:**

- `src/agents/clinc.ts`: `criarClinc(model)`, no mesmo formato do `criarAtendente`.
- `src/core/tools/clinc/tools.ts`: `clincTools = { somar: somarTool }`. A `somar` continua em
  `src/core/tools/somar.ts`, fora das pastas `clinc/` e `atendente/`, porque é compartilhada.
- O `.dependency-cruiser.js` já proíbe o clinc de importar qualquer coisa do atendente e vice-versa.

## Fase 3: entrada, `POST /api/clinc`

**Testes travados:**

- `tests/unit/index.test.ts`:
  - `POST /api/clinc` com `{ messages }` válido responde 200 com JSON (`{ text }`), usando o
    `MockLanguageModelV4`.
  - Body inválido (sem `messages`, tipo errado) responde 400.
  - `GET /api/clinc` responde 405 ou 404.
  - `/health` continua funcionando, movido pra `/api/health`.
- Teste do rate limit: a 21ª request do mesmo IP dentro de 1 minuto responde 429.
- Testes do zod (detalhados abaixo).

**Implementação:**

- `src/index.ts`: `new Hono<{ Bindings: Env }>()` com basePath `/api`, rota `POST /clinc`.
- Rate limit no `wrangler.jsonc`:
  ```jsonc
  "ratelimits": [
    { "name": "CLINC_RATE_LIMIT", "namespace_id": "1001", "simple": { "limit": 20, "period": 60 } }
  ]
  ```
  A chave é o IP do header `cf-connecting-ip`. Isso roda antes do zod e antes do agente, então uma
  request bloqueada não gasta nada.
- O modelo é criado por request a partir do `env`, usando `criarModelo` da Fase 1.
  **zod** (já é dependência, `zod` 4). Os schemas ficam em `src/core/guards/clinc/`, dentro da área
  do clinc no `.dependency-cruiser.js`:

1. **`clincRequestSchema`:** valida o body do `POST /api/clinc`. `messages` é uma lista de
   `{ role: "user" | "assistant", content: string }`. Se falhar, responde 400 com `{ error }`, sem
   chamar o agente.
2. **`envSchema`:** valida que `AI_GATEWAY_ID` está presente e não vazio, e que o binding `AI`
   existe. Se falhar, responde 500 com erro
   genérico, sem vazar qual variável falta.
3. **`clincResponseSchema`:** valida a resposta JSON `{ text: string }`. O handler usa pra tipar o
   retorno e o front pra validar o que recebe.

- Limites no `clincRequestSchema`, que também cortam custo de token: no máximo 20
  mensagens e 2.000 caracteres por mensagem, com `role` restrito a `user` e `assistant`. Assim
  ninguém manda `system` pra trocar as instruções do clinc.
- Validação com `safeParse` do zod direto no handler. Não entra o `@hono/zod-validator`, pra não
  adicionar dependência.

**Testes travados do zod:**

- Sem `messages`, `messages` vazio, `content` não string ou `role: "system"`: 400.
- Mais mensagens ou mais caracteres que o limite: 400.
- Body que não é JSON: 400.
- `env` sem uma das variáveis: 500, e o corpo não cita o nome da variável.

- O handler só traduz HTTP pra chamada do `criarClinc`. Quando o WhatsApp entrar, o atendente ganha
  a rota dele (o webhook da Meta) do mesmo jeito.

## Fase 4: gates de arquitetura (garantir que nada fure a borda)

- **dependency-cruiser:** nova regra `ai-providers-only-in-models`. Só `src/core/models/` pode
  importar `agents/models/ai-sdk` (e qualquer `@ai-sdk/*`, se o plano B entrar). Assim nenhum código monta um modelo sem passar
  pelo gateway.
- **Proibir `fetch` no `src/`:** hoje nenhum código nosso chama `fetch`, quem chama é o SDK. Isso
  garante que ninguém abra um caminho de saída sem passar pelo módulo de modelos.
  - ✅ **Feito:** `no-restricted-globals` (`fetch`) **só no oxlint** (`.oxlintrc.json`), num
    override para `src/**`. Os testes continuam podendo usar `vi.spyOn(globalThis, "fetch")`.
  - Conflito resolvido: a regra não está no ESLint. Se estivesse, o `eslint-plugin-oxlint` desligaria
    a cópia do ESLint (conferido: ele gera `"no-restricted-globals": "off"`), seguindo a regra do
    `LINTS.md` ("quando dois cobrem a mesma coisa, só um fica ligado").
  - ✅ **Feito:** `no-restricted-properties` para `globalThis.fetch` e `self.fetch`, também só no
    oxlint e no mesmo override. As três formas (`fetch`, `globalThis.fetch`, `self.fetch`) são
    barradas.
- Atualizar o `QUALITY_GATES.md` (seção Arquitetura) com as duas regras novas e a rota `/api/*`.

## Fase 5: front no mesmo Worker, com a home do Tokari

A home de teste é a do `frontend/tokari-reference/`. Ela já é um chat ("Ask Tokari") em
`assets/home.js`, que é um arquivo escrito à mão e legível, não minificado. Hoje ela responde com
respostas prontas: a função `ask` chama `answerFor(q)` dentro de um `setTimeout`.

**Mudança no front (`assets/home.js`):**

- Trocar o `setTimeout` + `answerFor` da função `ask` por um `fetch("/api/clinc", { method: "POST" })`
  mandando o histórico. `who: "me"` vira `role: "user"` e `who: "ai"` vira `role: "assistant"`.
- Mostrar o `text` da resposta no balão do chat. O componente `Rich` já renderiza `**negrito**` e
  `*itálico*`.
- Erros viram uma mensagem no balão: 429 ("muitas perguntas, espera um minuto"), 400 (mensagem
  longa demais) e o resto ("não consegui responder agora").
- `REPLIES`, `FALLBACK` e `answerFor` saem.
- As regras de `fetch` da Fase 4 valem só pro `backend/agent/src/`, então o front pode chamar `fetch`.

**Servir pelo Worker:**

- O Tokari espera rodar em `/tokari/`: o router e os caminhos de fonte e foto têm esse prefixo
  fixo. Em vez de mexer no bundle, o passo de build copia a pasta pra `frontend/dist/tokari/` e o
  `original.html` pra `frontend/dist/index.html`.
- `wrangler.jsonc`:
  ```jsonc
  "assets": {
    "directory": "../../frontend/dist",
    "not_found_handling": "single-page-application",
    "run_worker_first": ["/api/*"]
  }
  ```
  Com isso, `/tokari/...` serve os arquivos, `/api/*` vai pro Hono e qualquer outra rota cai no
  `index.html`.
- **Risco:** o `@cloudflare/vitest-plugin` lê o `wrangler.jsonc`, e o `frontend/dist` precisa
  existir antes de rodar os testes. Isso entra no CI como um passo de cópia antes do `agent / test`.
- O deploy passa a ser "copiar o front → `wrangler deploy`".

**Teste manual:** `wrangler dev`, abrir `/tokari/`, perguntar algo na home e ver a resposta do
clinc e a chamada nos logs do AI Gateway.

## Arquivos protegidos que vão mudar

Tudo isso precisa do seu review e do label `protected-approved`. O hook `block-gates.py` também
barra os agentes de editar esses arquivos.

1. **Fase 1:** `tests/unit/modelo.test.ts` (substitui o `gemini.test.ts`), `tests/evals/atendente.eval.ts`, `package.json`,
   `package-lock.json`, `wrangler.jsonc` e `worker-configuration.d.ts`.
2. **Fase 2:** `tests/unit/clinc.test.ts` e `tests/evals/clinc.eval.ts` (novos).
3. **Fase 3:** `tests/unit/index.test.ts` e `wrangler.jsonc` (rate limit).
4. **Fase 4:** `.dependency-cruiser.js` e `.oxlintrc.json` (o `.oxlintrc.json` já está feito).
5. **Fase 5:** `wrangler.jsonc` (assets).

## Porta: one-way ou two-way

Tudo é **two-way door**: dá pra desfazer trocando a integração do `criarModelo`, a rota ou a
config. A única coisa
perto de contrato público é a rota `/api/clinc` que o front vai consumir. Como o front é nosso e
sai no mesmo deploy, segue reversível.

## Ordem sugerida

1. ~~Definir o que o clinc faz~~: versão simples, um agente que soma (ver Fase 2).
2. Fase 0 no dashboard.
3. Fase 1: testes travados → commit `chore: lock tests` → implementação pelo pipeline.
4. Fase 2 (clinc) e Fase 3 (rota): mesmo fluxo.
5. Fase 4: o resto dos gates (regra do dependency-cruiser).
6. Fase 5: ligar a home do Tokari no `/api/clinc` e servir pelo Worker.
