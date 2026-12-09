# Ticket 2: criar o agente clinc (versão simples)

**Fase do plano:** 2 ([plano-borda-cloudflare.md](plano-borda-cloudflare.md))
**Status:** testes travados escritos, ainda não commitados. Implementação não começou.
**Depende de:** Ticket 1 (o eval usa `criarModelo`).

## Por quê

O clinc é o agente da home do site. Por enquanto ele só soma, pra provar o caminho inteiro
(home → Worker → clinc → AI Gateway → modelo). O comportamento de verdade vem depois.

## Decisões (ADR)

- **Instruções:** `"Você é o clinc. Use a tool somar para fazer contas."`
- **Uma tool só:** a `somar`.
- A `somar` continua em `src/core/tools/somar.ts`, fora das pastas `clinc/` e `atendente/`, porque
  é compartilhada.
- **Isolamento:** o `.dependency-cruiser.js` já proíbe o clinc de importar o atendente e
  vice-versa. Não mexer nessas regras.

## Testes travados (TDD)


## Implementação

1. `src/agents/clinc.ts`: `criarClinc(model)`, no formato do `criarAtendente`, devolvendo um
   `ToolLoopAgent`.
2. `src/core/tools/clinc/tools.ts`: `clincTools = { somar: somarTool }`.

## Arquivos protegidos

`tests/unit/clinc.test.ts`, `tests/evals/clinc.eval.ts`.

## Critério de aceite

- `npm run check` passa, incluindo o `arch` (dependency-cruiser) e o `dupes` (jscpd).
- `npm run eval` passa no `clinc.eval.ts`.

## Riscos

- **jscpd:** o `clinc.ts` fica quase igual ao `atendente.ts`, e o jscpd está com `threshold: 0` em
  `src/`. Se acusar, o código comum não pode ir pra uma pasta `clinc/` nem `atendente/`.
