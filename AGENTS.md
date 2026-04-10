# AGENTS.md — Delivery Note WebApp

## Project Overview

Internal web app for generating and managing English-language Delivery Notes with barcode scanning, Excel bulk upload, and multi-level approval workflow.

**Stack:** Next.js (TypeScript), Tailwind CSS, Supabase (PostgreSQL + Auth), Vercel

---

## Build / Dev / Test Commands

```bash
# Install dependencies
npm install

# Development server
npm run dev

# Production build
npm run build

# Start production server
npm run start

# Lint all files
npm run lint

# Run all tests
npm run test

# Run a single test file
npm run test -- path/to/test.test.tsx

# Run a single test by name
npm run test -- --testNamePattern="test name here"

# Type check
npx tsc --noEmit
```

Always run `npm run lint` and `npm run build` after making changes to verify correctness.

---

## Project Structure

```
src/
├── app/                    # Next.js App Router pages
│   ├── (auth)/             # Auth pages (login)
│   ├── (dashboard)/        # Protected pages
│   │   ├── delivery-notes/ # DN list, create, view
│   │   ├── master-data/    # Project master data upload & list
│   │   └── users/          # User management (admin)
│   ├── api/                # API route handlers
│   │   ├── delivery-notes/
│   │   ├── master-data/
│   │   └── users/
│   ├── layout.tsx
│   └── page.tsx
├── components/
│   ├── ui/                 # Reusable UI primitives (Button, Input, Table, Modal)
│   ├── forms/              # Form components (DN form, item entry)
│   ├── layout/             # Shell, Sidebar, Navbar
│   ├── delivery-note/      # DN-specific components (print view, item table)
│   └── scanner/            # Barcode/QR scanner component
├── lib/
│   ├── supabase/           # Supabase client, server, middleware helpers
│   ├── utils.ts            # Utility functions
│   ├── validations/        # Zod schemas for form/API validation
│   └── constants.ts        # App-wide constants
├── hooks/                  # Custom React hooks (useAuth, useDeliveryNote, etc.)
├── types/                  # TypeScript type definitions & Supabase generated types
│   ├── database.ts         # Supabase generated types
│   └── index.ts            # App-specific types
└── styles/
    └── globals.css         # Tailwind directives + print styles
```

---

## Code Style Guidelines

### TypeScript

- Strict mode enabled (`"strict": true` in tsconfig).
- Prefer `interface` for object shapes, `type` for unions/intersections.
- No `any` — use `unknown` and narrow, or define proper types.
- Use Supabase generated types from `types/database.ts` for all database rows.

### Imports

```typescript
// 1. React / Next.js
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
// 2. Third-party libraries
import { z } from "zod";
import { createClient } from "@/lib/supabase/client";
// 3. Components
import { Button } from "@/components/ui/button";
// 4. Types
import type { DeliveryNote } from "@/types";
// 5. Utilities & constants
import { formatDate } from "@/lib/utils";
```

- Use `@/` path alias for all imports within `src/`.
- Use `import type` for type-only imports.
- No barrel files (`index.ts` re-exports) except for `components/ui/`.

### Naming Conventions

| Entity            | Convention              | Example                      |
|-------------------|-------------------------|------------------------------|
| Files & folders   | kebab-case              | `delivery-notes/page.tsx`    |
| React components  | PascalCase              | `DeliveryNoteForm`           |
| Custom hooks      | camelCase with `use`    | `useDeliveryNotes`           |
| Functions         | camelCase               | `generateDnNumber`           |
| Constants         | SCREAMING_SNAKE_CASE    | `MAX_UPLOAD_SIZE`            |
| Zod schemas       | camelCase + `Schema`    | `deliveryNoteSchema`         |
| Database tables   | snake_case              | `delivery_notes`             |
| Types/Interfaces  | PascalCase              | `DeliveryNote`, `DeliveryItem` |

### Formatting

- Single quotes for strings, double quotes only in JSX attributes.
- No semicolons.
- 2-space indentation.
- Trailing commas in multi-line structures.
- Max line length: 100 characters.
- Use Prettier with project config — do not override formatting settings.

### React / Next.js Conventions

- Use App Router (`src/app/`), not Pages Router.
- Server Components by default; add `"use client"` only when needed (state, effects, event handlers, browser APIs).
- Keep client components small — extract logic into hooks or server actions.
- Use Server Actions for mutations instead of custom API routes when possible.
- Use `next/font` for fonts; no external font CDN links.
- Use `next/image` for all images; no raw `<img>` tags.

### Error Handling

- API routes and Server Actions: return `{ error: string } | { data: T }` pattern.
- Use `try/catch` around all Supabase calls and file operations.
- Validate all inputs with Zod before database operations.
- Display errors via toast notifications (use a toast library like `sonner` or `react-hot-toast`).
- Never expose raw database errors to the client — return generic messages.

```typescript
// Server Action example
export async function createDeliveryNote(formData: FormData) {
  const parsed = deliveryNoteSchema.safeParse(rawData)
  if (!parsed.success) return { error: "Invalid input data" }

  const { data, error } = await supabase.from("delivery_notes").insert(parsed.data)
  if (error) return { error: "Failed to create delivery note" }

  return { data }
}
```

### Tailwind CSS

- Use Tailwind utility classes directly — no `@apply` in CSS except for print styles.
- Use `cn()` (clsx + tailwind-merge) for conditional class merging.
- Follow mobile-first responsive design: base = mobile, `md:` = tablet, `lg:` = desktop.
- Print styles go in `globals.css` using `@media print`.
- Do not create separate CSS files per component.

### Database (Supabase)

- Use the Supabase JS client v2.
- Server-side: use `createServerClient()` from `@supabase/ssr`.
- Client-side: use `createBrowserClient()` from `@supabase/ssr`.
- All queries should be in Server Components, Server Actions, or API routes — minimize client-side queries.
- RLS must be enabled on every table; never use `service_role` key on the client.
- Use Supabase migrations for schema changes (store in `supabase/migrations/`).

### Testing

- Use Vitest as the test runner (configured in `vitest.config.ts`).
- Use `@testing-library/react` for component tests.
- Test file naming: `*.test.tsx` or `*.test.ts`, co-located with source files.
- Prioritize testing: validation logic, data transforms, Server Actions, critical UI flows.

---

## Key Domain Rules

1. **Master data is the source of truth** — Piece Mark lookups must validate against `projects_master`.
2. **Weight snapshot** — When adding an item to a DN, snapshot the current `net_weight` into `weight_at_time`.
3. **DN Number format** — `DN-YYYYMMDD-XXX` (auto-generated, manually overridable).
4. **Approval flow** — Draft → Checked → Approved. Only Draft status can be edited.
5. **All text in English** — no hardcoded non-English strings anywhere in the UI or code.
