# SaaS Multi-Tenant Multi-Application Identity Platform · Vue Frontend

English | [简体中文](README.zh-CN.md) | [繁體中文](README.zh-TW.md) | [日本語](README.ja.md)

The Vue frontend of the SaaS multi-tenant multi-application identity platform — Vite + Pinia + shadcn-vue, with an env-driven single URL (ADR-0014).

This repo is the runnable companion project for Case 2 "SaaS Multi-Tenant Multi-Application Identity Platform" (Chapters 39-42) of *Vue: From Basics to Real-World Projects* (Amazon eBook), and is the **source of truth** for the code blocks in the book manuscript.

## Quick Start

```bash
npm install        # Install dependencies
npm test           # Full test suite (real-chain foundation: needs DATABASE_URL and a real nextjs on :5101; fails fast when env is missing)
npm run dev        # Local development (Vite)
npm run build      # Production build
```

The above covers this frontend repo; to run the full business chain you also need to start the companion backend and database as described in each chapter (see Chapter 39).

## Features

- Multi-tenant / multi-application / user / role / menu / API key / audit event management pages (1:1 mapping with the react repo)
- orval reads the shared repo's OpenAPI to generate `src/api/endpoints/` (vue-query client)
- Since v0.4.0, backend configuration has collapsed into env: `src/api/env.ts` as the single adapter point + 3 getters in `backend-config.ts`

## Tech Stack

| Technology | Version |
| :--- | :--- |
| Vue | ^3.5.0 |
| Vue Router | ^4.5.0 |
| Pinia | ^2.3.0 |
| @tanstack/vue-query | ^5.62.0 |
| orval | ^7.5.0 |
| reka-ui (shadcn-vue primitive) | ^2.10.3 |
| TypeScript | ^5.7.0 |
| Vite | ^6.0.0 |
| Vitest | ^2.1.0 |
| Tailwind CSS | ^4.3.3 |

> Dependency versions match the `version_lock` in `version-lock.json`; do not introduce libraries outside the lock.

## Companion Book and Chapter Mapping

> When the same case repo is later bound to other books, add a book subsection under this section.

### Vue: From Basics to Real-World Projects (Amazon eBook)

- Manuscript baseline: tag `v0.3.55-20260925` (frozen; the code listings in the book follow this)
- Manuscript scope: Case 2 "SaaS Multi-Tenant Multi-Application Identity Platform", covering Chapters 39-42

| Chapter | Topic | Source Files |
| :--- | :--- | :--- |
| 39 | Case 2: SaaS architecture and multi-tenancy | `src/pages/TenantListPage.vue`, `src/components/tenant-switcher.vue` |
| 40 | Case 2: unified authentication and RBAC | `src/pages/LoginPage.vue`, `src/pages/RoleMenuGrantPage.vue`, `src/pages/MenuTreePage.vue` |
| 41 | Case 2: the full member lifecycle | `src/pages/UserListPage.vue`, `src/components/tenant-switcher.vue` |
| 42 | Full-stack project wrap-up and deployment | `src/main.ts`, `vite.config.ts` |

## Quick Links

- [CLAUDE.md](CLAUDE.md) — Development conventions and coding standards
- [Architecture](ARCHITECTURE.md) — A DeepWiki-style seven-chapter quick tour (overview / system architecture / module breakdown / data flow / dependency surface / configuration & deployment / quality gates)
- [功能规格.md](docs/functions/function-tree.md) — Feature names, descriptions, and acceptance criteria
- [Future development plan](PLAN.md) — To-dos and iteration directions
- [Changelog](CHANGELOG.md) — Version change history
