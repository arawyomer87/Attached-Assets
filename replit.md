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

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.

## StoryLearn AI

Arabic RTL educational web app at `/` (artifact id: `artifacts/storylearn`, port 23934).

### Architecture

- **Frontend**: React + Vite, fully Arabic RTL (`dir="rtl"`, `lang="ar"`), Cairo Google Font, Tailwind CSS + shadcn components
- **Backend**: Express 5 API server at port 8080, proxied via `/api` path
- **AI**: Replit OpenAI AI Integration (no user API key needed) — `gpt-5.4` for story text, `gpt-image-1` for comic panel images
- **Storage**: `localStorage` (no database for student data)
- **Proxy**: Vite dev server proxies `/api` → `localhost:8080`

### Pages

| Path | Description |
|------|-------------|
| `/` | Landing page — two portal cards (Teacher / Student) |
| `/teacher` | Teacher dashboard — story generation form, story grid, scoreboard tab |
| `/student` | Student portal — name entry, immersive story player with auto-advance |
| `/scoreboard` | Ranked leaderboard from localStorage |
| `/report` | Post-story report with mastery score, concepts mastered/weak |

### Data Flow

- `storylearn_stories` (localStorage) — all generated stories
- `activeStory` (localStorage) — currently shared story for students
- `storylearn_scores` (localStorage) — all student scores
- `storylearn_latestReport` (localStorage) — latest completed student report

### API

- `POST /api/stories/generate` — generates story (text + 3 comic panel images via AI). Takes ~60-90 seconds. Returns `GeneratedStory` JSON. Falls back to a sample water-cycle story if AI fails.

### Key Files

- `artifacts/storylearn/src/pages/` — all 5 page components
- `artifacts/storylearn/src/lib/store.ts` — localStorage utilities
- `artifacts/api-server/src/routes/stories.ts` — story generation route
- `lib/api-spec/openapi.yaml` — API spec (source of truth for codegen)
- `lib/api-client-react/src/generated/api.ts` — generated `useGenerateStory` hook

### Content Rules (Saudi Conservative)

- Female characters: hijab + abaya at all times
- Male characters: thobe or conservative clothing
- Arabic/Middle Eastern appearance
- No violence, blood, or weapons
- Child-safe, bright, educational atmosphere
- No text inside generated images
