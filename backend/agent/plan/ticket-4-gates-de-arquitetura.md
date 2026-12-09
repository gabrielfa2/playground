# Ticket 4: gates de arquitetura (nada fura a borda)

**Fase do plano:** 4 ([plano-borda-cloudflare.md](plano-borda-cloudflare.md))
**Status:** metade feita. As regras de `fetch` no oxlint estão prontas, mas não commitadas.
**Depende de:** Ticket 1 (o caminho `agents/models/ai-sdk` precisa existir no código).

## Por quê

Garantir por regra automática, e não por memória, que nenhum código chame o modelo ou a internet
sem passar pelo módulo de modelos (`src/core/models/`), que é o único que fala com o AI Gateway.

## Decisões (ADR)

- **Proibir `fetch` em `src/`**, só no oxlint, num override de `src/**` no `.oxlintrc.json`:
  - `no-restricted-globals`: `fetch`.
  - `no-restricted-properties`: `globalThis.fetch` e `self.fetch`.
  - Os testes podem continuar usando `vi.spyOn(globalThis, "fetch")`.
  - **Sem conflito de lint:** a regra não está no ESLint. O `eslint-plugin-oxlint` gera `"off"` pras
    duas no ESLint (conferido), seguindo o `LINTS.md`: quando dois cobrem a mesma coisa, só um fica
    ligado.
  - Formas indiretas (`const { fetch } = globalThis`, `globalThis["fetch"]`) não foram testadas.
- **dependency-cruiser, regra nova `ai-providers-only-in-models`:** só `src/core/models/` pode
  importar `agents/models/ai-sdk` (e qualquer `@ai-sdk/*`, se o plano B do Ticket 1 entrar).

## Checklist

1. [x] `.oxlintrc.json`: override de `fetch` (feito; `lint:ox` e `lint:es` passam; arquivo de teste
       confirmou que as três formas são barradas).
2. [ ] `.dependency-cruiser.js`: regra `ai-providers-only-in-models`.
3. [ ] Teste rápido da regra: um import de `agents/models/ai-sdk` fora de `src/core/models/` faz o
       `npm run arch` falhar. Apagar o arquivo de teste depois.
4. [ ] `QUALITY_GATES.md`, seção Arquitetura: as duas regras novas e a rota `/api/*`.

## Arquivos protegidos

`.oxlintrc.json`, `.dependency-cruiser.js`.

## Critério de aceite

- `npm run check` passa.
- O teste rápido do item 3 falha como esperado.
