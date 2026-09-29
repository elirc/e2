# Northstar CMS

Northstar CMS is a learning-oriented, Strapi-style headless CMS scaffold built with Next.js and TypeScript. The current pass prioritizes realistic structure and domain boundaries over a fully installed production stack, so the codebase is useful to study, extend, and evolve.

## What is included
- Admin UI structure for content types, entries, media, API tokens, webhooks, and settings
- Seeded auth and RBAC model for admin, editor, author, viewer, and service clients
- Dynamic content-type metadata with generated-style REST routes
- Entry lifecycle state, revision history, localization, and webhook fan-out hooks
- Media upload route that writes to local disk
- Prisma schema representing the intended long-term data model
- CLI scaffolding for content-type export and starter type generation

## Stack
- Next.js App Router
- React
- TypeScript
- Tailwind CSS
- In-memory service/store layer for the current learning MVP
- Prisma schema scaffold for future persistence

## Project layout
- `src/app`: admin pages and API routes
- `src/components`: UI shells and reusable product components
- `src/lib/cms`: domain contracts, RBAC, query helpers, seeded data, and store/services
- `src/lib/server`: request actor resolution and API response helpers
- `prisma/schema.prisma`: target persistence model
- `docs`: architecture notes, plugin guide, and generated model exports
- `scripts/cms.js`: CLI scaffolding

## Local flow
1. Run `npm run dev`
2. Open `http://localhost:3000`
3. Use the seeded admin credentials shown on the landing page or `/setup`
4. Explore `/admin` and the REST endpoints under `/api`

## Auth flow
- `POST /api/admin/auth/local` issues a cookie session
- `POST /api/admin/auth/register` creates a local user
- `POST /api/admin/auth/forgot-password` creates a reset token preview
- `POST /api/admin/auth/reset-password` applies the new password
- API tokens can be issued and revoked from the token routes

## API examples
```bash
curl http://localhost:3000/api/health
curl http://localhost:3000/api/system/meta
curl "http://localhost:3000/api/article?locale=en&publicationState=preview&populate=*"
curl -X POST http://localhost:3000/api/admin/auth/local \
  -H "content-type: application/json" \
  -d "{\"email\":\"admin@northstar.local\",\"password\":\"demo-admin-123\"}"
```

## Plugin guide
See [docs/plugin-development.md](docs/plugin-development.md).

## Important note
This repo currently simulates a production-grade CMS architecture with an in-memory backend so the code stays easy to learn from. The fastest path to production is replacing `src/lib/cms/store.ts` with Prisma-backed repositories and transactions while keeping the surrounding module boundaries intact.

## CMS boundary learning course

[Start the source-based course](astraupskill/README.md) for public publication rules, typed content validation, atomic rejection and the regression suite.
