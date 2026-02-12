# FitCoach - Fitness Coaching Web App

## Overview

FitCoach is a Progressive Web App (PWA) for fitness coaching that serves two user types:

1. **Trainers** — Manage up to 10 clients, create custom workout/nutrition plans, view client progress
2. **Independent Clients** — Self-track workouts, nutrition, body measurements, and progress

Core features include JWT authentication, workout plan creation with a built-in exercise library (40+ exercises), nutrition logging with macro tracking, body measurement tracking, activity logging (steps, water, sleep), TDEE/macro calculator (Mifflin-St Jeor equation), trainer-client connection system, weekly/monthly reports with charts, GDPR compliance (data export, account deletion), light/dark theme support, PWA support (installable on mobile devices with offline caching), food database search (Open Food Facts API), barcode scanning for food products (html5-qrcode), interactive onboarding wizard, and floating action button (FAB) for quick logging.

### PWA Configuration

- **Manifest**: `client/public/manifest.json` — app name, icons (192x192, 512x512), display: standalone, theme color #1e40af
- **Service Worker**: `client/public/sw.js` — network-first caching strategy for static assets, bypasses API calls, offline fallback to cached `/`
- **Registration**: Service worker registered in `client/src/main.tsx` on window load
- **Meta Tags**: `client/index.html` includes theme-color, apple-mobile-web-app-capable, apple-touch-icon, manifest link, Open Graph tags
- **Icons**: `client/public/icon-192.png` and `client/public/icon-512.png`

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend

- **Framework**: React 18 with TypeScript, bundled by Vite
- **Routing**: Wouter (lightweight client-side router, NOT React Router)
- **State Management**: TanStack React Query for server state, React Context for auth and theme
- **UI Components**: shadcn/ui (new-york style) built on Radix UI primitives with Tailwind CSS
- **Charts**: Recharts (line charts, bar charts, pie charts for progress/reports)
- **Forms**: React Hook Form with Zod resolvers via `@hookform/resolvers`
- **File Uploads**: Uppy with AWS S3 presigned URL flow (via Replit Object Storage)
- **Path aliases**: `@/` maps to `client/src/`, `@shared/` maps to `shared/`

The frontend lives in `client/src/` with pages in `client/src/pages/`, reusable components in `client/src/components/`, and hooks in `client/src/hooks/`. The app has separate navigation for trainers vs clients defined in `app-layout.tsx`.

### Backend

- **Framework**: Express.js running on Node.js with TypeScript (via tsx)
- **Database**: PostgreSQL with Drizzle ORM
- **Authentication**: JWT tokens (jsonwebtoken + bcrypt), sent via Authorization header and cookies
- **Schema**: Defined in `shared/schema.ts` using Drizzle's pgTable definitions with Zod validation schemas via `drizzle-zod`
- **API Pattern**: RESTful JSON API under `/api/` prefix
- **File Storage**: Replit Object Storage (Google Cloud Storage integration) with presigned URL upload flow
- **Exercise Data**: Static in-memory library in `server/exercises.ts` (40+ exercises with metadata)

### Database Schema (PostgreSQL via Drizzle)

Key tables defined in `shared/schema.ts`:
- **users** — email, passwordHash, userType (trainer/client), profile info, GDPR consent
- **trainer_clients** — many-to-many trainer-client relationships with status (active/inactive/pending)
- **user_goals** — goal type, target/current weight, TDEE-calculated macro targets, activity level
- **custom_exercises** — trainer-created exercises with images/videos
- **workout_plans** — plans with duration, days per week
- **workout_days** — individual days within a plan
- **workout_exercises** — exercises within each day (sets, reps, rest)
- **workout_logs** — completed workout sessions
- **exercise_logs** — individual exercise performance within a session
- **nutrition_plans** — trainer-created nutrition plans
- **meal_templates** — reusable meal templates
- **nutrition_logs** — daily meal entries with macros
- **body_measurements** — weight, body fat, circumference measurements
- **activity_logs** — daily steps, water, sleep, active minutes
- **notification_settings** — per-user notification preferences

Schema migrations are managed with `drizzle-kit push` (command: `npm run db:push`).

### API Structure

All API routes are registered in `server/routes.ts`:
- `POST /api/auth/register` — User registration with bcrypt password hashing
- `POST /api/auth/login` — JWT token generation
- `GET /api/auth/me` — Current user info
- `PUT /api/users/profile` — Update profile
- `DELETE /api/users/account` — GDPR account deletion (cascade)
- `GET /api/users/export` — GDPR data export (JSON)
- `GET/POST /api/goals` — User fitness goals with TDEE calculations
- `GET/POST /api/workouts/plans` — Workout plan CRUD
- `GET/POST /api/workouts/logs` — Workout logging
- `GET/POST /api/nutrition/logs` — Nutrition/meal logging
- `GET /api/nutrition/logs/summary` — Daily nutrition summary
- `GET/POST /api/measurements` — Body measurements
- `GET/POST /api/activity` — Daily activity tracking
- `GET /api/exercises/library` — Static exercise library
- `GET/POST /api/exercises/custom` — Trainer custom exercises
- `GET/POST /api/trainer/clients` — Trainer-client management
- `GET /api/trainer/clients/:id/overview` — Client overview for trainers
- `GET /api/reports/weekly` — Weekly aggregated report
- `GET /api/reports/monthly` — Monthly aggregated report
- `GET /api/reports/progress` — Progress chart data
- `GET/PUT /api/notifications/settings` — Notification preferences

### Auth Flow

- JWT tokens with 24-hour expiry, stored client-side
- `authMiddleware` validates Bearer tokens on protected routes
- `trainerOnly` middleware restricts trainer-specific endpoints
- Auth context (`client/src/lib/auth.tsx`) manages user state and provides login/register/logout/refreshUser

### Build & Development

- **Dev**: `npm run dev` — runs tsx server with Vite dev middleware (HMR)
- **Build**: `npm run build` — Vite builds client to `dist/public/`, esbuild bundles server to `dist/index.cjs`
- **Production**: `npm start` — serves built assets via Express static middleware
- **DB Push**: `npm run db:push` — pushes Drizzle schema to PostgreSQL
- In development, Vite is set up as middleware on the Express server (`server/vite.ts`), while in production, pre-built static files are served (`server/static.ts`)

## External Dependencies

- **PostgreSQL** — Primary database, connected via `DATABASE_URL` environment variable
- **Drizzle ORM** — Schema definition, query building, and migrations
- **Replit Object Storage** — File uploads via Google Cloud Storage with presigned URLs (integration in `server/replit_integrations/object_storage/`)
- **bcrypt** — Password hashing (10 rounds)
- **jsonwebtoken** — JWT authentication tokens
- **Recharts** — Data visualization charts
- **Uppy** — Client-side file upload UI with S3-compatible backend
- **shadcn/ui + Radix UI** — Component library
- **Tailwind CSS** — Utility-first styling
- **date-fns** — Date formatting and manipulation
- **Zod** — Schema validation (shared between client and server via `drizzle-zod`)
- **TanStack React Query** — Server state management and caching

### Environment Variables Required

- `DATABASE_URL` — PostgreSQL connection string (required)
- `SESSION_SECRET` — JWT signing secret (falls back to default if not set)
- `PUBLIC_OBJECT_SEARCH_PATHS` — Object storage public paths (optional)