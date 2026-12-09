# Lints

Lista de lints do projeto, por categoria. Cada um tem uma tarefa só, para não brigarem entre si.
Todos rodam no máximo de regras; quando dois cobrem a mesma coisa, só um fica ligado (ver
"Regras para não ter conflito" no fim).

Status: `backend/agent` já tem Prettier, oxlint, ESLint (typescript-eslint, sonarjs, oxlint,
prettier) e tsc configurados. Roda tudo com `npm run check` dentro da pasta.

Stack: `frontend/` (React + TypeScript), `backend/agent` (worker na Cloudflare, TypeScript) e
`backend/supabase` (SQL).

## Formatação

- [ ] **Prettier**: formata TS, TSX, JSON, CSS, Markdown e YAML. É o único que mexe em espaço, aspas e quebra de linha.
- [ ] **sqlfluff fix**: formata os arquivos SQL (dialeto `postgres`), que o Prettier não cobre.

## TypeScript e React

- [ ] **oxlint**: primeira passada, rápida. Todas as categorias ligadas (`correctness`, `suspicious`, `pedantic`, `perf`, `restriction` escolhidas) e os plugins `typescript`, `react`, `react-hooks`, `jsx-a11y`, `import`, `unicorn`, `promise`, `vitest`.
- [ ] **ESLint + typescript-eslint** (`strict-type-checked`): regras que precisam dos tipos, como promise sem `await`, `any` escondido e condição sempre verdadeira.
- [ ] **eslint-plugin-oxlint**: desliga no ESLint tudo o que o oxlint já checa, para não ter erro em dobro.
- [ ] **eslint-config-prettier**: desliga no ESLint as regras de estilo, para não brigar com o Prettier.
- [ ] **eslint-plugin-react-refresh**: garante que os componentes funcionem com o hot reload do Vite.
- [x] **local/no-comments** (regra própria, em `backend/agent/tests/lint-rules/`): proíbe comentários no código. Só aceita `@ts-expect-error` com motivo, `prettier-ignore` e `/// <reference>`. Comentários que desligam lint também são proibidos (`noInlineConfig`).
- [ ] **eslint-plugin-sonarjs**: complexidade cognitiva, código repetido dentro do arquivo e lógica suspeita.

## Tipos

- [ ] **tsc --noEmit**: checagem de tipos com `strict` e os extras `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `noImplicitOverride`, `noPropertyAccessFromIndexSignature`, `noFallthroughCasesInSwitch` e `verbatimModuleSyntax`.

## CSS

- [ ] **stylelint** (`stylelint-config-standard`): erros e más práticas de CSS. A partir da versão 16 ele não formata mais, então não briga com o Prettier.

## SQL e banco

- [ ] **sqlfluff lint**: estilo e erros nas migrações (nomes, aliases, `SELECT *`, etc).
- [ ] **squawk**: migrações perigosas, como lock longo, coluna `NOT NULL` sem default e índice sem `CONCURRENTLY`.
- [ ] **supabase db lint**: erros em funções `plpgsql` (variável errada, tipo errado), usando o `plpgsql_check`.

## Arquivos de configuração e docs

- [ ] **markdownlint-cli2**: estrutura dos Markdown (títulos, listas, links). Usa o preset de Prettier para não brigar com ele.
- [ ] **yamllint**: chaves duplicadas e erros em YAML. Com as regras de formatação desligadas, porque quem formata é o Prettier.
- [ ] **actionlint**: erros nos workflows do GitHub Actions.
- [ ] **shellcheck**: erros em scripts shell (`.claude/scripts/`, hooks).

## Texto e commits

- [ ] **typos**: palavras escritas errado em código, nomes e comentários.
- [ ] **commitlint** (`config-conventional`): mensagem de commit no padrão `feat:`, `fix:`, `chore:`.

## Regras para não ter conflito

- Só o **Prettier** formata TS, CSS, Markdown e YAML. Só o **sqlfluff** formata SQL. Nenhum lint pode ter regra de formatação ligada.
- O **oxlint** roda primeiro. O **ESLint** só fica com o que o oxlint não sabe fazer (regras que precisam dos tipos e plugins que o oxlint não tem).
- A config do ESLint termina sempre com `eslint-plugin-oxlint` e `eslint-config-prettier`, nessa ordem, para eles desligarem o que sobrou duplicado.
- Descartar **Biome**: ele faz formatação e lint ao mesmo tempo e brigaria com o Prettier e o oxlint.
- Descartar **eslint-plugin-boundaries**: o **dependency-cruiser** (no `QUALITY_GATES.md`) já checa import entre camadas.
- Descartar **eslint-plugin-prettier**: deixa o ESLint lento. O Prettier roda como passo separado (`prettier --check`).
- Ordem no CI: formatação → oxlint → ESLint → tsc → stylelint → SQL → resto.
