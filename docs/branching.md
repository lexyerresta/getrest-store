# Branches and environments

One long-lived branch per environment. Work moves forward only through pull requests:

```text
feat/<topic> ──PR──▶ develop ──PR──▶ staging ──PR──▶ main
                     preview         staging         production (getrest.nodezio.com, www.getrest.my.id)
hotfix/<topic> from main ──PR──▶ main, then merge main back into develop
```

| Branch | Purpose | Vercel |
|---|---|---|
| `feat/<topic>` | One feature, branched from `develop`. Short-lived; deleted after merge. | Preview deployment per push |
| `fix/<topic>` | A non-urgent fix, branched from `develop`. | Preview deployment per push |
| `develop` | Integration of finished features. | Preview deployment (branch URL) |
| `staging` | Release candidate to check before going live. | Preview deployment with staging env vars (payment sandbox) |
| `main` | What runs in production. | Production deployment |
| `hotfix/<topic>` | Urgent production fix, branched from `main`. | Preview deployment per push |

## Rules

- Never commit directly to `develop`, `staging` or `main`; open a pull request.
- Promote with merge commits (`develop` → `staging` → `main`) so each environment keeps the history it shipped.
- Payment changes are tested on `staging` (sandbox keys) before they are promoted to `main` (live keys).
- Secrets live in Vercel Environment Variables (Production / Preview, per branch), never in the repository.
