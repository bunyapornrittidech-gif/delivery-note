# Delivery Note WebApp — Implementation Plan

> Generated from PRD.md analysis on 2026-04-07

---

## Phase 1: Project Setup & Infrastructure ⬜

- [ ] **1.1** Initialize Next.js project with TypeScript (`npx create-next-app@latest`)
- [ ] **1.2** Install and configure Tailwind CSS ( included with create-next-app)
- [ ] **1.3** Install dependencies
  - [ ] `@supabase/supabase-js` `@supabase/ssr` — Supabase client
  - [ ] `xlsx` — Excel file parser
  - [ ] `html5-qrcode` — Barcode/QR scanner
  - [ ] `zod` — Input validation
  - [ ] `clsx` `tailwind-merge` — Conditional classnames (`cn()`)
  - [ ] `sonner` — Toast notifications
  - [ ] `@react-pdf/renderer` — PDF generation
- [ ] **1.4** Create `.env.local` with Supabase credentials (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`)
- [ ] **1.5** Create Supabase project and run migrations
  - [ ] `supabase/migrations/001_create_projects_master.sql`
  - [ ] `supabase/migrations/002_create_delivery_notes.sql`
  - [ ] `supabase/migrations/003_create_delivery_items.sql`
  - [ ] `supabase/migrations/004_create_profiles.sql`
- [ ] **1.6** Configure RLS policies on all tables
- [ ] **1.7** Set up Supabase Auth (email/password provider)
- [ ] **1.8** Create utility files
  - [ ] `src/lib/supabase/client.ts` — Browser client
  - [ ] `src/lib/supabase/server.ts` — Server client
  - [ ] `src/lib/supabase/middleware.ts` — Auth middleware
  - [ ] `src/lib/utils.ts` — `cn()`, `formatDate()`, helpers
  - [ ] `src/lib/constants.ts` — App-wide constants
- [ ] **1.9** Generate Supabase types → `src/types/database.ts`
- [ ] **1.10** Initialize Git repo, connect GitHub, deploy skeleton to Vercel

---

## Phase 2: Authentication & User Management ⬜

- [ ] **2.1** Create auth context/provider (`src/hooks/useAuth.ts`)
- [ ] **2.2** Build Login page (`src/app/(auth)/login/page.tsx`)
  - [ ] Email/password form
  - [ ] Error handling & validation
  - [ ] Redirect to dashboard on success
- [ ] **2.3** Create auth middleware (`src/middleware.ts`) — protect `/dashboard/*` routes
- [ ] **2.4** Create `profiles` table linked to `auth.users` for role storage (Admin/Staff)
- [ ] **2.5** Build User Management page (`src/app/(dashboard)/users/page.tsx`) — Admin only
  - [ ] List all users with role badges
  - [ ] Create user form (email, password, name, role)
  - [ ] Edit user modal (name, role)
  - [ ] Delete user with confirmation
- [ ] **2.6** Create RBAC helper (`src/lib/auth.ts`) — `requireAdmin()`, `requireAuth()`
- [ ] **2.7** Create API routes for user CRUD (`src/app/api/users/`)

---

## Phase 3: Project Master Data Management ⬜

- [ ] **3.1** Build Master Data upload page (`src/app/(dashboard)/master-data/page.tsx`)
  - [ ] Drag-and-drop file upload area
  - [ ] File type validation (.xlsx, .xls only)
  - [ ] Upload progress indicator
  - [ ] Success/error feedback (toast)
- [ ] **3.2** Create upload API route (`src/app/api/master-data/upload/route.ts`)
  - [ ] Parse Excel file using `xlsx`
  - [ ] Validate required columns: piece_mark, description, total_qty, unit, net_weight
  - [ ] Validate data types (numeric for qty/weight)
  - [ ] Check for duplicates within file
  - [ ] Upsert into `projects_master` table
  - [ ] Return summary (inserted/updated/skipped counts)
- [ ] **3.3** Build Master Data list view
  - [ ] Searchable, paginated table (`src/components/ui/data-table.tsx`)
  - [ ] Columns: Piece Mark, Description, Total Qty, Unit, Net Weight
  - [ ] Search by piece_mark or description
- [ ] **3.4** Build inline edit & delete for master items
- [ ] **3.5** Add "Clear All Master Data" action (Admin only, with confirmation)

---

## Phase 4: Delivery Note Entry & Barcode Scanning ⬜

- [ ] **4.1** Build DN creation page (`src/app/(dashboard)/delivery-notes/new/page.tsx`)
- [ ] **4.2** Create DN header form component (`src/components/forms/dn-header-form.tsx`)
  - [ ] Delivery Date (date picker)
  - [ ] Vehicle Registration No., Driver Name
  - [ ] Delivery Note No. — auto-gen `DN-YYYYMMDD-XXX` with manual override
  - [ ] Ref No., JOB No.
  - [ ] Project Name, Customer Name, Contract No.
  - [ ] Sender Name, Department, Remarks
  - [ ] Prepared By, Checked By, Approved By (text fields + date)
- [ ] **4.3** Implement auto DN number generation logic (`src/lib/utils.ts`)
  - [ ] Query latest DN number for today → increment sequence
  - [ ] Format: `DN-YYYYMMDD-001`
- [ ] **4.4** Create Zod validation schema (`src/lib/validations/delivery-note.ts`)
  - [ ] Validate all header fields
  - [ ] Validate items array (min 1 item)
- [ ] **4.5** Build Item Entry component (`src/components/forms/dn-item-entry.tsx`)
  - [ ] Piece Mark input field with debounced autocomplete/lookup
  - [ ] Auto-fill description, unit, net weight from `projects_master`
  - [ ] Quantity input
  - [ ] "Add Item" button → adds to item list
  - [ ] Validation: Piece Mark must exist in master data
  - [ ] Display error if piece mark not found
- [ ] **4.6** Build Barcode/QR Scanner component (`src/components/scanner/barcode-scanner.tsx`)
  - [ ] Camera-based scanning using `html5-qrcode`
  - [ ] Decode scanned value → populate Piece Mark field
  - [ ] Toggle camera on/off
  - [ ] Mobile-optimized fullscreen scanner mode
- [ ] **4.7** Build Items Table component (`src/components/delivery-note/dn-items-table.tsx`)
  - [ ] Columns: No., Piece Mark, Description, Qty, Unit, Net Weight
  - [ ] Edit/delete individual items
  - [ ] Footer: Total Qty, Total Net Weight
- [ ] **4.8** Implement save draft (status = "Draft")
  - [ ] Server Action or API route to insert into `delivery_notes` + `delivery_items`
  - [ ] Snapshot `net_weight` → `weight_at_time` on each item
- [ ] **4.9** Build DN list page (`src/app/(dashboard)/delivery-notes/page.tsx`)
  - [ ] Table: DN Number, Date, Customer, Status (badge), Actions
  - [ ] Filter by status (Draft/Checked/Approved)
  - [ ] Search by DN number or customer name
  - [ ] Click row → view detail

---

## Phase 5: Delivery Note View & Print Layout ⬜

- [ ] **5.1** Build DN detail/view page (`src/app/(dashboard)/delivery-notes/[id]/page.tsx`)
  - [ ] Display all header info
  - [ ] Display items table with totals
  - [ ] Action buttons: Edit (if Draft), Print, PDF Export, Status actions
- [ ] **5.2** Build Print View component (`src/components/delivery-note/dn-print-view.tsx`)
  - [ ] A4-optimized layout using Tailwind print utilities
  - [ ] Company header / logo placeholder
  - [ ] All header fields (DN Number, Date, Customer, etc.)
  - [ ] Items table: No., Piece Mark, Description, Qty, Unit, Net Weight
  - [ ] Footer row: Total Quantity & Total Net Weight
- [ ] **5.3** Build Signatures section in print view
  - [ ] Sender (Name, Dept, Date, Signature Line)
  - [ ] Receiver (Name, Dept, Date, Signature Line)
  - [ ] Prepared By / Checked By / Approved By (Name, Date, Signature Line)
- [ ] **5.4** Add standard footnote in print view
  - [ ] *"Note: Original to Customer, 1 copy to Accounting Dept, 1 copy to Security Guard House."*
- [ ] **5.5** Add print CSS (`@media print`) in `src/styles/globals.css`
  - [ ] Hide navigation, buttons, non-printable elements
  - [ ] Set A4 page size, margins
  - [ ] Page break rules for multi-page DNs
- [ ] **5.6** Implement PDF export (client-side or server-side)
  - [ ] Option A: `@react-pdf/renderer` — generate PDF from React component
  - [ ] Option B: Browser `window.print()` → Save as PDF
- [ ] **5.7** Add "Print" button on DN detail page

---

## Phase 6: Approval Workflow ⬜

- [ ] **6.1** Implement status transition logic
  - [ ] Draft → Checked (action by Checked By user)
  - [ ] Checked → Approved (action by Approved By user)
  - [ ] Only Draft status allows editing
- [ ] **6.2** Add "Mark as Checked" button on DN detail page (visible when status = Draft)
- [ ] **6.3** Add "Mark as Approved" button on DN detail page (visible when status = Checked)
- [ ] **6.4** Record approval timestamps
  - [ ] `checked_at` (timestamp) — when status changed to Checked
  - [ ] `approved_at` (timestamp) — when status changed to Approved
  - [ ] Add migration for new columns
- [ ] **6.5** Restrict edit/delete actions to Draft status only
- [ ] **6.6** Build Approval dashboard (`src/app/(dashboard)/delivery-notes/pending/page.tsx`)
  - [ ] List DNs pending check (status = Draft)
  - [ ] List DNs pending approval (status = Checked)
  - [ ] Quick-action buttons (Check / Approve)

---

## Phase 7: Navigation & App Shell ⬜

- [ ] **7.1** Build layout shell (`src/components/layout/shell.tsx`)
- [ ] **7.2** Build Sidebar component (`src/components/layout/sidebar.tsx`)
  - [ ] Dashboard / Home
  - [ ] New Delivery Note
  - [ ] Delivery Notes List
  - [ ] Master Data
  - [ ] User Management (Admin only)
- [ ] **7.3** Build Navbar component (`src/components/layout/navbar.tsx`)
  - [ ] App title / logo
  - [ ] Logged-in user name + role badge
  - [ ] Logout button
- [ ] **7.4** Build Dashboard home page (`src/app/(dashboard)/page.tsx`)
  - [ ] Summary cards: Total DN, Pending Check, Pending Approval
  - [ ] Recent Delivery Notes table
- [ ] **7.5** Configure route groups `(auth)/` and `(dashboard)/` in App Router

---

## Phase 8: Polish & Quality Assurance ⬜

- [ ] **8.1** Language audit — ensure 100% English, no hardcoded Thai/other strings
- [ ] **8.2** Responsive design testing
  - [ ] Mobile: barcode scanning page (touch-friendly, camera access)
  - [ ] Tablet: data entry forms
  - [ ] Desktop: list views, admin pages
  - [ ] Print: A4 document layout
- [ ] **8.3** Performance optimization
  - [ ] Add Supabase indexes on `piece_mark`, `dn_number`, `status`, `delivery_date`
  - [ ] Debounce Piece Mark lookup (300ms)
  - [ ] Lazy-load barcode scanner component (`next/dynamic`)
- [ ] **8.4** Security review
  - [ ] Verify all RLS policies active on every table
  - [ ] API routes check auth session server-side
  - [ ] No `service_role` key exposed to client
  - [ ] Input sanitization (Zod on all endpoints)
- [ ] **8.5** Error handling audit
  - [ ] Toast notifications on all mutations (success + error)
  - [ ] Form validation with inline error messages
  - [ ] Loading spinners on async operations
  - [ ] 404 page for invalid DN IDs
  - [ ] Global error boundary
- [ ] **8.6** Write tests
  - [ ] Zod validation schemas
  - [ ] Server Actions (create/update DN)
  - [ ] Excel parsing logic
  - [ ] DN number generation
  - [ ] Critical UI flows (create DN, add items, submit)
- [ ] **8.7** Cross-browser testing (Chrome, Edge, Safari)
- [ ] **8.8** Final Vercel deployment & domain setup

---

## Dependency Order (Execution Sequence)

```
Phase 1 (Setup & Infrastructure)
  ├─→ Phase 2 (Auth & Users)
  │     └─→ Phase 7 (Navigation & Shell) — can start early
  ├─→ Phase 3 (Master Data) — depends on DB schema from Phase 1
  └─→ Phase 4 (DN Entry & Scanning) — depends on Phase 3 (master data lookup)
        └─→ Phase 5 (DN View & Print) — depends on Phase 4
              └─→ Phase 6 (Approval Workflow) — depends on Phase 4 & 5
                    └─→ Phase 8 (Polish & QA) — final pass
```

---

## Tech Stack Reference

| Layer          | Technology                         |
|----------------|-------------------------------------|
| Framework      | Next.js 14+ (App Router, TypeScript)|
| Styling        | Tailwind CSS                        |
| Database       | Supabase (PostgreSQL)               |
| Auth           | Supabase Auth (email/password)      |
| Validation     | Zod                                 |
| Excel Parsing  | xlsx                                |
| Barcode Scan   | html5-qrcode                        |
| PDF Export     | @react-pdf/renderer                 |
| Toast          | sonner                              |
| Hosting        | Vercel                              |
| CI/CD          | GitHub → Vercel auto-deploy         |

---

## Estimated Effort

| Phase | Description                    | Est. Time |
|-------|--------------------------------|-----------|
| 1     | Project Setup & Infrastructure | 1–2 days  |
| 2     | Authentication & Users         | 1–2 days  |
| 3     | Master Data Management         | 1–2 days  |
| 4     | DN Entry & Barcode Scanning    | 2–3 days  |
| 5     | DN View & Print Layout         | 1–2 days  |
| 6     | Approval Workflow              | 1 day     |
| 7     | Navigation & App Shell         | 0.5 day   |
| 8     | Polish & QA                    | 2–3 days  |
| **Total** |                              | **10–16 days** |
