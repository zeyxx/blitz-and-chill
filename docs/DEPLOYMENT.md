# Deployment Workflow

## Overview

B&C uses a **staging → production** workflow for safe deployments with active users.

```
feature branch → staging (auto-deploy preview) → main (auto-deploy production)
```

## Branches

- **`main`** — Production. Auto-deploys to https://blitz-and-chill-web.vercel.app
  - Must be tested and stable
  - Only merge after validation on staging
  - Mom Test and real users run from main

- **`staging`** — Staging/QA. Auto-deploys preview to Vercel preview URL
  - Feature validation before prod
  - Mirrors production config exactly
  - Safe to test breaking changes

- **Feature branches** — Local development
  - Branch from `main` or `staging`
  - Use descriptive names: `feat/move-replay`, `fix/board-bug`

## Deployment Process

### Before Merging to `main`:

1. **Create feature branch from `main`:**
   ```bash
   git checkout main
   git pull origin main
   git checkout -b feat/your-feature
   ```

2. **Work locally, commit, push:**
   ```bash
   git push -u origin feat/your-feature
   ```

3. **Merge to staging for QA:**
   ```bash
   git checkout staging
   git pull origin staging
   git merge feat/your-feature
   git push origin staging
   ```

4. **Wait for Vercel preview deploy** (~2-3 min)
   - Visit preview URL (Vercel will comment on git)
   - Test features, check for errors
   - Verify no regression

5. **If validated, merge staging → main:**
   ```bash
   git checkout main
   git pull origin main
   git merge staging
   git push origin main
   ```

6. **Vercel auto-deploys to production** (~2-3 min)
   - Monitor for errors via Vercel dashboard
   - Check drains for runtime errors (if configured)

### Rollback (if production breaks):

```bash
# Revert the last commit on main
git revert HEAD
git push origin main

# Or reset to previous commit (destructive, avoid)
git reset --hard <commit>
git push -f origin main
```

## Monitoring

- **Production logs:** `vercel logs blitz-and-chill-web.vercel.app`
- **Error scan:** `vercel logs <url> --level error --since 1h`
- **Drains (if configured):** Check external monitoring (Sentry, Datadog, etc.)

## Environment Variables

Vercel Sensitive env vars (non-pullable after creation):
- `NEXT_PUBLIC_SOCKET_URL` — Socket.IO server
- `NEXT_PUBLIC_SOLANA_NETWORK` — devnet / testnet / mainnet
- `AUTH_SECRET` — Better Auth session encryption

Non-sensitive vars (pullable):
- `NEXT_PUBLIC_VERCEL_ENV` — auto-set by Vercel (production / preview / development)

## Timeline

- Feature branch → staging: Immediate (branch push)
- Staging preview deploy: ~2-3 minutes
- Staging → main merge: Manual (after validation)
- Main → production deploy: ~2-3 minutes (auto)
- Production stable: +5 minutes after READY (error scan complete)

## Validation Checklist (before prod)

- [ ] All tests pass locally (`npm test --workspace=@blitzchill/web`)
- [ ] TypeScript clean (`npm run build`)
- [ ] Feature works on staging preview
- [ ] No console errors in browser
- [ ] Responsive on mobile (if UI change)
- [ ] i18n parity (EN/FR translations match)
- [ ] No performance regression (Lighthouse score)

---

**Mom Test constraint:** With active users, prod deploys require validation on staging. Never push directly to main without staging QA.
