# Quality Gates

Todo PR precisa passar por todos os gates marcados. Cada gate roda localmente por um comando e no
CI (`.github/workflows/`) como um job próprio, para aparecer como um check separado no PR.

Os arquivos de config dos gates são travados junto com os testes: o agente não pode afrouxar uma
regra para fazer o código passar.

Stack considerada: `frontend/` (TypeScript), `backend/agent` (worker na Cloudflare, TypeScript) e
`backend/supabase` (Postgres, migrações e policies).

## Caminhos protegidos

- [x] **protected-paths + CODEOWNERS + hook `block-tests.py`**: PR que mexe em testes, `.claude/`
  ou `.github/` precisa de revisão do dono e do label `protected-approved`.
  Atenção: os caminhos de testes ainda apontam para `suparust/` e precisam ser atualizados.

## Lint e formatação

A lista completa de lints, um por linha, está em [LINTS.md](LINTS.md).

- [ ] **oxlint + ESLint** (front e worker): erros comuns, `any`, promises soltas, regras de hooks.
  ESLint só para o que o oxlint não cobre.
- [ ] **Prettier** (front e worker): formatação.
- [ ] **tsc --noEmit** (front e worker): checagem de tipos em modo estrito.
- [ ] **sqlfluff** ou **squawk** (Supabase): lint das migrações. O squawk pega migrações perigosas,
  como lock longo em tabela grande.

## Duplicação

- [ ] **jscpd** (todo o código): código copiado e colado.

## Dead code

- [ ] **knip** (front e worker): exports, arquivos e dependências não usados.

## Complexidade

- [ ] **Regras de complexidade do oxlint/ESLint**: funções longas ou muito aninhadas.

## Banco (Supabase)

- [ ] **Advisors do Supabase (splinter)**: tabela sem RLS, policy fraca, índice faltando.
- [ ] **pgTAP** (`supabase test db`): testes das tabelas, policies RLS e funções.
- [ ] **Tipos gerados + `git diff --exit-code`**: os tipos TS gerados do schema batem com o banco.

## Segurança das dependências

- [ ] **npm audit** ou **OSV-Scanner**: vulnerabilidades conhecidas.

## Segurança do código

- [ ] **CodeQL** ou **Semgrep**: padrões inseguros, injeção.

## Segredos

- [ ] **gitleaks** ou **trufflehog**: senhas e chaves commitadas (chave do Supabase, tokens da
  Cloudflare).

## Arquitetura

- [ ] **dependency-cruiser**: imports proibidos entre camadas, dependências circulares.

## Testes

- [ ] **Testes travados** (vitest): escritos antes da implementação, commitados como fonte da
  verdade. Testes de código alterado durante a implementação vão para `triage-test`.
- [ ] **Testes do worker** (vitest com o pool do Workers): o agente rodando no runtime da Cloudflare.

## Cobertura

- [ ] **vitest coverage**: % mínimo de código testado.

## Qualidade dos testes

- [ ] **Stryker**: testes de mutação, que acham testes que não pegam mudanças no código.

## Agente de IA

- [ ] **Evals**: casos fixos com resposta esperada para o agente, com nota mínima para passar.

## Decisão

- [ ] **One-way door / two-way door**: o PR declara se a mudança é reversível. One-way door
  (schema, dados, contrato público) exige revisão humana.

## CI

- [ ] **actionlint**: erros nos workflows do GitHub.

## Higiene

- [ ] **typos**: erros de digitação.
- [ ] **commitlint**: padrão das mensagens de commit.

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
