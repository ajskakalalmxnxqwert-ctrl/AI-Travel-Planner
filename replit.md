# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)
- **AI**: OpenAI via Replit AI Integrations (`gpt-5-mini`)

## Structure

```text
artifacts-monorepo/
├── artifacts/              # Deployable applications
│   ├── api-server/         # Express API server
│   └── travel-packing/     # AI Travel Packing List Generator (React + Vite)
├── lib/                    # Shared libraries
│   ├── api-spec/           # OpenAPI spec + Orval codegen config
│   ├── api-client-react/   # Generated React Query hooks
│   ├── api-zod/            # Generated Zod schemas from OpenAPI
│   ├── db/                 # Drizzle ORM schema + DB connection
│   ├── integrations-openai-ai-server/  # OpenAI server client + utilities
│   └── integrations-openai-ai-react/   # OpenAI React hooks
├── scripts/                # Utility scripts
├── pnpm-workspace.yaml
├── tsconfig.base.json
├── tsconfig.json
└── package.json
```

## Artifacts

### `artifacts/travel-packing` — AI Travel Packing List Generator

A full-featured React + Vite web app that generates personalized travel packing lists using AI.

**Features:**
- Trip details form (destination, days, season, trip type, activities, gender, accommodation, weather sensitivity)
- AI-powered packing list generation via `POST /api/packing/generate`
- Categories: Clothing, Toiletries, Electronics, Documents, Travel Essentials, Activity Specific
- Smart quantity calculation based on trip length
- Interactive checklist (check/uncheck, add/remove/edit items)
- Progress bar showing packing completion
- AI Travel Tips section (weather, local, safety, cultural tips)
- Export: Copy to clipboard, Print, Download PDF
- localStorage persistence

**Frontend packages:** framer-motion, react-hook-form, zod, jspdf, jspdf-autotable, canvas-confetti

### `artifacts/api-server` — Express API Server

- Route `POST /api/packing/generate` — generates packing list via OpenAI gpt-5-mini
- Depends on: `@workspace/api-zod`, `@workspace/integrations-openai-ai-server`

## TypeScript & Composite Projects

Every package extends `tsconfig.base.json` which sets `composite: true`. The root `tsconfig.json` lists all packages as project references.

## Root Scripts

- `pnpm run build` — runs `typecheck` first, then recursively runs `build` in all packages
- `pnpm run typecheck` — runs `tsc --build --emitDeclarationOnly` using project references

## Packages

### `artifacts/api-server` (`@workspace/api-server`)

Express 5 API server.
- Entry: `src/index.ts`
- App setup: `src/app.ts`
- Routes: `src/routes/index.ts`, `src/routes/packing/index.ts`
- Depends on: `@workspace/db`, `@workspace/api-zod`, `@workspace/integrations-openai-ai-server`

### `lib/db` (`@workspace/db`)

Database layer using Drizzle ORM with PostgreSQL.

### `lib/api-spec` (`@workspace/api-spec`)

OpenAPI 3.1 spec (`openapi.yaml`) with endpoints:
- `GET /healthz`
- `POST /packing/generate`

Run codegen: `pnpm --filter @workspace/api-spec run codegen`

### `lib/integrations-openai-ai-server` (`@workspace/integrations-openai-ai-server`)

Server-side OpenAI client using Replit AI Integrations proxy.
- Environment variables auto-configured: `AI_INTEGRATIONS_OPENAI_BASE_URL`, `AI_INTEGRATIONS_OPENAI_API_KEY`
