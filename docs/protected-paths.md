# Protected paths

PRs that touch these paths need a Code Owner review and the `protected-approved` label,
otherwise the `Testes e config de agentes não alterados` check fails:

- `suparust/frontend/tests/`
- `suparust/backend/tests/`
- `.claude/`
- `.github/`

The check lives in `.github/workflows/protected-paths.yml` and runs on `pull_request_target`,
so it always uses the workflow from `main`.
