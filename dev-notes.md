# Usar o playground para aprender e praticar o tdd.

1. Lint Rules
    - Um ponto de atenção: como as regras são determinísticas e o agente não pode relaxá-las sozinho, vale travar também os arquivos de config (eslint.config.js, Cargo.toml/clippy.toml) no mesmo commit dos testes. Senão o agente pode "resolver" um erro de lint desligando a regra.
2. Locked tests written before junior work blocked deterministicly
    - Aquele video da preguiça que fala sobre escrever os testes antes de construir.
    - tdd da loren e do matt.
    - os proprios testes são um dos gates determinitisticos de verificação do trabalho.
    - quando cada teste estiver validado, faça o commit deles no Git (git add tests/ && git commit -m "chore: lock tests"). Esse commit será a sua fonte da verdade para o Git diff.

3. GitHub CI Quality Gates e Evals

# Gap Código/Decisão:

O matt acertou no arquivo, mas errou na função dele. o context e o ADR viram o hub para analisar as decisões por trás de cada arquivo. porque o código só mostra a sintaxe, mas não sabe as decisões por trás daquela sintaxe, o por que daquela sintaxe.
 - Eu organizaria por decisão, como você já faz, e criaria um caminho do arquivo até a decisão. Assim o agente tem o contexto das decisões por trás daquele arquivo.

O pipeline fica:

1. Escrevo os Locked Tests a "mão" com o Claude

o Loop ainda é o mesmo e funciona na memória:

1. Haiku busca o que a mudança precisa.
2. Sonnet implementa.
3. Opus faz o quality review.
4. Sonnet corrige.
5. O mesmo opus confere se cada achado foi corrigido. Se faltar algo, volta para o sonnet.
6. Outro opus verifica no worker e no Supabase locais.
7. Sonnet corrige.
8. O mesmo opus confere se cada achado foi corrigido. Se faltar algo, volta para o sonnet.

------------------------

playground/suparust/
├── backend/            # Rust
│   ├── Cargo.toml
│   └── src/
│       ├── main.rs         # Axum, rotas, CORS
│       ├── db.rs           # pool sqlx/tokio-postgres
│       ├── meta.rs         # schemas, tabelas, colunas (pg_catalog)
│       ├── rows.rs         # select/insert/update/delete
│       └── sql.rs          # execução de SQL livre
├── frontend/           # Vite + React + TS
│   └── src/
│       ├── api/            # cliente tipado
│       ├── components/     # sidebar, grid, editor
│       └── pages/
└── docker-compose.yml  # Postgres de teste