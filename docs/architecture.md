# Northstar CMS Architecture

## Intent
This repo is organized like a real self-hosted headless CMS even though the current learning pass uses an in-memory runtime instead of a fully installed database stack.

## Layers
- `src/app`: Next.js pages and route handlers. This is the product surface for the admin UI, public REST API, and system endpoints.
- `src/components`: UI building blocks for the admin shell, schema previews, and entry editor screens.
- `src/lib/cms`: Domain contracts, demo data, RBAC, query helpers, and the service/store layer.
- `src/lib/server`: HTTP helpers, request actor resolution, cookie/session helpers, and API metadata.
- `prisma/schema.prisma`: Target persistence contract for when the in-memory store is replaced by Prisma.
- `scripts/cms.js`: Simple CLI for exporting model definitions and generating starter types.

## Runtime model
- Local auth uses cookie-based demo sessions.
- API tokens use hashed opaque tokens with scopes.
- Content types are metadata-driven and feed both the admin form preview and content API routes.
- Entries keep lifecycle state, locale, revision snapshots, and webhook fan-out hooks.
- Media uploads write to `public/uploads` and are cataloged by the store layer.

## Next steps to productionize
1. Swap `src/lib/cms/store.ts` for Prisma repositories and transactions.
2. Replace the seeded auth data with real user persistence and invite flows.
3. Add GraphQL schema generation from content-type metadata.
4. Move webhook retries into a background worker or queue.
5. Add structured logging, request IDs, and test coverage around the service layer.
