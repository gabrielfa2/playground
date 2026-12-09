1. Branch protection. Sem ela o CI roda, mas não impede o merge. No GitHub, em Settings → Branches, marque como obrigatórios:
   - todos os checks agent / ...;
   - secrets, actionlint, commitlint;
   - one-way / two-way door e Testes e config de agentes não alterados;
   - "Require review from Code Owners".
2. Provedor de LLM das evals. Falta escolher qual. Depois disso eu instalo o pacote (ex.: @ai-sdk/anthropic) e você coloca a chave como secret no GitHub.
3. Semgrep aqui no sandbox. Recebeu 403 ao baixar as regras. Vale rodar npm run sast uma vez na sua máquina para confirmar que funciona.
4. A brecha do npm install. O junior não consegue editar o package.json, mas ainda consegue adicionar dependência com npm install <pacote>. O PR pega isso pelo CODEOWNERS. Se quiser fechar também no hook, eu faço.

Fora isso, o que resta já não é do agent:
- Supabase: sqlfluff/squawk, splinter, pgTAP e tipos gerados.
- Frontend: lints, gates e size-limit.