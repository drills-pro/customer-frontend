---
name: deploy-k8s
description: Use when changing the Dockerfile, nginx.conf, build args, env vars, the GitHub workflow, or anything that must match ../k8s.
---

# Build and deploy contract

`.github/workflows/docker-publish.yml`: PR, merge-queue and push runs run the `check` job (format, lint, typecheck). A push to
`main` builds `ghcr.io/drills-pro/customer-frontend/frontend:<sha>` with `docker/build-push-action` and then, in the inline
`deploy` job, checks out `drills-pro/k8s` with `K8S_REPO_PAT`, validates the **digest** (`build-push-action` output; a tag alone
fails), runs `kustomize edit set image` in `apps/frontend-user/app/kustomization.yaml`, commits the pin and pushes with a rebase
retry. Flux rolls it out. The workflow does not call `drills-pro/k8s/.github/workflows/bump-image.yml`: GitHub does not resolve
cross-repo reusable `uses:` calls, so those steps are inlined.

Must stay in sync with `../k8s/apps/frontend-user/app`:

- nginx listens on **3000**; Deployment probes hit `/`; SPA fallback `try_files $uri /index.html`.
- Host `app.drills.pro`; its callback and logout URLs are registered in the Zitadel app.
- `ingress.yaml` has a cert-manager `Certificate` and Traefik `IngressRoute`; `canary.yaml` is the Flagger Canary and there is
  no Service manifest (Flagger owns the apex, `-primary` and `-canary` Services). Rollouts: `../k8s` skill `canary-rollout`.
- Pull secret `ghcr-pull`; image path/name in the kustomization must not change.

New `VITE_*` var: add `ARG` in the Dockerfile, a line in the workflow `build-args`, and `.env.example`. They are public by construction.
Never edit or push `../k8s` unprompted.
