# Ramsha's Wedding Tracker

A role-based, production-ready wedding task management web app. Built with Next.js 14, Prisma, iron-session, and a custom Rose Gold design system.

---

## Roles

| Role | Capabilities |
|------|-------------|
| **SUPERADMIN** | Manages headings, admins, all tasks/subtasks, version history restore, activity logs, settings |
| **ADMIN** | Creates and manages tasks/subtasks, views own activity, changes own password |

---

## Local Setup

### 1. Prerequisites

- Node.js 18+
- A PostgreSQL database (Neon recommended — free tier works)

### 2. Install dependencies

```bash
cd "Engagement tracker"
npm install
```

### 3. Create environment file

```bash
cp .env.example .env
```

Edit `.env` and fill in:

```env
# Pooled Neon URL (for runtime)
DATABASE_URL="postgresql://user:password@host/db?sslmode=require&pgbouncer=true"

# Direct Neon URL (for Prisma migrations — bypasses pgbouncer)
DIRECT_URL="postgresql://user:password@host/db?sslmode=require"

# Session secret — generate with: openssl rand -base64 32
SESSION_SECRET="your-32-plus-character-random-string-here"

# Used only during seed
SEED_SUPERADMIN_USERNAME="superadmin"
SEED_SUPERADMIN_PASSWORD="YourStrong!Password1"

NEXT_PUBLIC_APP_URL="http://localhost:3000"
```

### 4. Run database migrations

```bash
npx prisma migrate dev --name init
npx prisma generate
```

### 5. Seed the superadmin account

```bash
npx prisma db seed
```

### 6. Start the development server

```bash
npm run dev
```

App runs at **http://localhost:3000** — redirects to `/login`.

---

## Vercel Deployment

### 1. Create a Vercel project

```bash
npm install -g vercel
vercel login
vercel --prod
```

### 2. Add Vercel Postgres (Neon) integration

In the Vercel dashboard → your project → **Storage** → **Create Database** → Postgres.

After creation, Vercel automatically sets `POSTGRES_URL` and related vars. You'll need:
- `DATABASE_URL` → use the **Pooled connection string** (append `?pgbouncer=true`)
- `DIRECT_URL` → use the **Direct connection string**

### 3. Set environment variables in Vercel

Go to **Settings → Environment Variables** and add:

| Key | Value |
|-----|-------|
| `DATABASE_URL` | Pooled Neon URL (`?pgbouncer=true`) |
| `DIRECT_URL` | Direct Neon URL |
| `SESSION_SECRET` | 32+ char random string |
| `NEXT_PUBLIC_APP_URL` | `https://your-app.vercel.app` |

### 4. Run migrations on Vercel

After first deployment, run migrations against the hosted database:

```bash
# Set DIRECT_URL in your local .env pointing to production DB, then:
npx prisma migrate deploy
npx prisma db seed
```

Or use `vercel env pull` to download production env vars, then run seed locally.

---

## First Login

1. Open the app URL
2. Log in with the credentials set in `SEED_SUPERADMIN_USERNAME` / `SEED_SUPERADMIN_PASSWORD`
3. You are now logged in as **Superadmin**

To create an Admin:
1. Navigate to **Admin Management** → **Create Admin**
2. Copy the generated credentials from the one-time dialog
3. Share credentials with the admin — they will be forced to change their password on first login

---

## PWA Icons

Placeholder SVG icons are provided in `public/icons/`. To generate proper PNG icons before production:

```bash
npm install --save-dev sharp
npm run generate-icons
```

This creates `icon-192x192.png`, `icon-512x512.png`, and `apple-touch-icon.png` from the SVG source.

---

## Browser Testing Checklist

- [ ] **Chrome desktop** — login, create task, verify version history
- [ ] **Safari macOS** — verify modals, session cookies, copy-once credentials dialog
- [ ] **Safari iPhone** — bottom nav, expandable cards, 44px touch targets
- [ ] **Chrome Android** — PWA install prompt, bottom nav

## PWA Installation (iOS Safari)

1. Open the app in Safari on iPhone
2. Tap the **Share** button (box with arrow)
3. Tap **Add to Home Screen**
4. Tap **Add** — the app installs with the rose gold icon

---

## Project Structure

```
src/
├── app/
│   ├── (auth)/login            # Login page
│   ├── (auth)/change-password  # First-time password change
│   ├── (dashboard)/
│   │   ├── dashboard           # Role-split stats dashboard
│   │   ├── tasks               # Task management (all roles)
│   │   ├── headings            # Heading management (SUPERADMIN)
│   │   ├── users               # Admin management (SUPERADMIN)
│   │   ├── activity            # Activity logs (filtered by role)
│   │   ├── settings            # App settings (SUPERADMIN)
│   │   └── profile             # Change password (all roles)
│   └── api/                    # REST API routes
├── components/
│   ├── layout/                 # Sidebar, BottomNav, TopBar, DashboardShell
│   ├── tasks/                  # TaskCard, SubtaskRow, VersionHistoryPanel, forms
│   ├── users/                  # UserTable, CreateUserDialog, CopyOnceCredentials
│   ├── activity/               # ActivityTable, ActivityFilters, ActionTypeBadge
│   ├── shared/                 # PageHeader, EmptyState, ConfirmDialog, etc.
│   └── ui/                     # shadcn/ui components (Rose Gold themed)
├── lib/
│   ├── prisma.ts               # Singleton Prisma client
│   ├── session.ts              # iron-session config and helpers
│   ├── rbac.ts                 # Role-based permission matrix
│   ├── version-history.ts      # Snapshot and restore helpers
│   ├── activity-logger.ts      # Append-only audit log helper
│   └── validations/            # Zod schemas
├── middleware.ts               # Edge middleware: auth, role guards
└── types/session.d.ts          # Session type declarations
```

---

## Security Notes

- Passwords hashed with bcrypt (cost 12) — never stored in plaintext
- Login locked for 15 minutes after 5 failed attempts
- Sessions invalidated immediately on deactivate or password reset via `session_version`
- Activity logs are **append-only** — never updated or deleted
- Version history preserves orphaned records (no FK on `entity_id`)
- All API routes re-validate auth and role server-side (middleware alone is not sufficient)
