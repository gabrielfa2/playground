# Quality Gates

Todo PR precisa passar por todos os gates marcados. Cada gate roda localmente por um comando e no
CI (`.github/workflows/`) como um job próprio, para aparecer como um check separado no PR.

Os arquivos de config dos gates são travados junto com os testes: o agente não pode afrouxar uma
regra para fazer o código passar.

Stack considerada: `frontend/` (TypeScript), `backend/agent` (worker na Cloudflare, TypeScript) e
`backend/supabase` (Postgres, migrações e policies).

## Caminhos protegidos

- [x] **protected-paths + CODEOWNERS + hook `block-gates.py`**: PR que mexe em testes, `.claude/`
  ou `.github/` precisa de revisão do dono e do label `protected-approved`.
  Protege qualquer pasta `tests/` do repo, os arquivos de config dos gates do agent (incluindo
  `wrangler.jsonc` e os `package-lock.json`) e os arquivos que mudam um gate só por existirem
  (`.semgrepignore`, `.gitleaksignore`, `.gitleaks.toml`, `typos.toml`, `.npmrc`, `.editorconfig`).
  As três listas (hook, CODEOWNERS e `protected-paths.yml`) precisam andar juntas.
  O hook barra os agentes de editar `.claude/` e `.github/` também.

## Lint e formatação

A lista completa de lints, um por linha, está em [LINTS.md](LINTS.md).

- [x] **oxlint + ESLint** (front e worker; feito no agent): erros comuns, `any`, promises soltas, regras de hooks.
  ESLint só para o que o oxlint não cobre.
- [x] **Prettier** (front e worker; feito no agent): formatação.
- [x] **tsc --noEmit** (front e worker; feito no agent): checagem de tipos em modo estrito.
- [ ] **sqlfluff** ou **squawk** (Supabase): lint das migrações. O squawk pega migrações perigosas,
  como lock longo em tabela grande.

## Duplicação

- [x] **jscpd** (feito no agent): código copiado e colado. Qualquer bloco repetido de 50 tokens ou mais
  bloqueia.

## Dead code

- [x] **knip** (front e worker; feito no agent): exports, arquivos e dependências não usados.

## Complexidade

- [x] **Regras de complexidade do oxlint/ESLint** (feito no agent): funções longas ou muito aninhadas.

## Banco (Supabase)

- [ ] **Advisors do Supabase (splinter)**: tabela sem RLS, policy fraca, índice faltando.
- [ ] **pgTAP** (`supabase test db`): testes das tabelas, policies RLS e funções.
- [ ] **Tipos gerados + `git diff --exit-code`**: os tipos TS gerados do schema batem com o banco.

## Segurança das dependências

- [x] **npm audit** (feito no agent): vulnerabilidades conhecidas, qualquer nível bloqueia.

## Segurança do código

- [x] **Semgrep** (feito no agent): padrões inseguros, injeção. Regras `p/typescript`, `p/javascript`
  e `p/owasp-top-ten`.

## Segredos

- [x] **gitleaks** (feito: varre o histórico do repo inteiro): senhas e chaves commitadas (chave do Supabase, tokens da
  Cloudflare).

## Arquitetura

- [x] **dependency-cruiser** (feito no agent): imports proibidos entre camadas, dependências circulares.
  1 Worker: `src/index.ts` (hono) monta `/atendente` e `/clinc` e ninguém importa ele.
  `atendente.ts` e `clinc.ts` só são importados pelo `index.ts`. Atendente e clinc não se importam
  (nem em `core/*/atendente` e `core/*/clinc`). `core` não importa os arquivos do topo,
  `core/tools` não usa `cache`, e `cache` é folha e só é usado por `core`.

## Testes

- [ ] **Testes travados** (vitest): escritos antes da implementação, commitados como fonte da
  verdade. Testes de código alterado durante a implementação vão para `triage-test`.
- [x] **Testes do worker** (`@cloudflare/vitest-plugin`; configurado no agent): o agente rodando no runtime da Cloudflare.

## Cobertura

- [x] **vitest coverage** (configurado no agent): mínimo de 80% em linhas, branches, funções e
  statements.

## Qualidade dos testes

- [x] **Stryker** (feito no agent, mínimo de 80%): testes de mutação, que acham testes que não pegam mudanças no código.

## Agente de IA

- [x] **Evals** (configurado no agent, `tests/evals/*.eval.ts`, `npm run eval`): casos fixos com resposta esperada para o agente, com nota mínima para passar.

## Decisão

- [x] **One-way door / two-way door**: o PR declara se a mudança é reversível (template em
  `.github/pull_request_template.md`). One-way door (schema, dados, contrato público) só passa com o
  label `one-way-approved`.

## CI

- [x] **actionlint**: erros nos workflows do GitHub.
- [x] **Jobs do CI**: cada gate do agent é um check separado no PR (`agent / <gate>`).

## Higiene

- [x] **typos** (repo inteiro, roda na raiz): erros de digitação. Palavras em português que ele não conhece vão
  em `_typos.toml`.
- [x] **commitlint**: padrão Conventional Commits (`feat: ...`, `fix: ...`) nos commits do PR.

## Performance do front

- [ ] **size-limit**: bundle grande demais.

## Prioridade sugerida

1. Lint, formatação e tipos: a base de todo o resto.
2. Segredos: gitleaks, porque o projeto vai ter chaves do Supabase e da Cloudflare.
3. Banco: advisors do Supabase e pgTAP, porque dados de clínica exigem RLS correto.
4. Testes travados e evals do agente.
5. Dead code e duplicação: knip e jscpd.

## Pendente fora do repo

- [ ] Marcar os jobs do CI como obrigatórios no GitHub (Settings → Branches → Branch protection →
  Require status checks). Sem isso o CI roda, mas não bloqueia o merge.
