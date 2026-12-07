.PHONY: lint lint-front lint-back fmt dupes

export PATH := $(HOME)/.cargo/bin:$(PATH)

lint: lint-front lint-back

lint-front:
	cd frontend && npm run lint && npm run typecheck

lint-back:
	cd backend && cargo fmt --check && cargo clippy --all-targets -- -D warnings

fmt:
	cd frontend && npm run lint:fix
	cd backend && cargo fmt

.PHONY: db-up db-down db-reset db-psql

db-up:
	docker compose up -d --wait

db-down:
	docker compose down

db-reset:
	docker compose down -v && docker compose up -d --wait

db-psql:
	docker compose exec postgres psql -U postgres -d suparust

# Gate: código duplicado (copy/paste). Config em .jscpd.json; falha acima do threshold.
JSCPD_VERSION := 5.4.3

dupes:
	npx --yes jscpd@$(JSCPD_VERSION) --config .jscpd.json --no-tips
