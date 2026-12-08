# SmartEdu — VTU Student Academic Performance Analytics & Risk Prediction System

**Institution:** Rao Bahadur Y Mahabaleshwarappa Engineering College (RYMEC)  
**Department:** Computer Science and Engineering (CSE)  
**University / Scheme:** VTU · 2022 Scheme (Configurable)

---

## 1. Project Overview

SmartEdu is a full-stack academic management, performance analytics, and early academic risk prediction platform built for engineering departments. It enforces strict role-based access control across **HOD**, **Admin**, and **Faculty**, supports an approval workflow for attendance and marks across Semesters 1–8, provides explainable rule-based risk prediction and faculty interventions, and dispatches faculty assignment emails via Supabase Edge Functions.

---

## 2. Technology Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, Lucide Icons, Recharts, SheetJS (`xlsx`), jsPDF (`jspdf` + `jspdf-autotable`)
- **Backend:** Supabase (Authentication, PostgreSQL, Row Level Security, Edge Functions)
- **Email:** Resend API (primary) + configurable server-side SMTP fallback in `send-assignment-email`

---

## 3. Installation & Environment Setup

```powershell
cd c:\PROJECTS\smartedu
npm install
```

Copy `.env.example` to `.env.local` and add your public Supabase project credentials:

```env
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-or-publishable-key
```

> **Security Note:** Never put `SUPABASE_SERVICE_ROLE_KEY`, `RESEND_API_KEY`, or `SMTP_PASS` in `.env.local` or any `VITE_` variable.

---

## 4. Supabase Setup & Migration Order

Run the SQL migrations in **Supabase → SQL Editor** in exact numerical order:

1. `supabase/migrations/0001_initial_schema.sql`
2. `supabase/migrations/0002_rls_policies.sql`
3. `supabase/migrations/0003_phase3_rbac_hardening.sql`
4. `supabase/migrations/0004_phase4_academic_management.sql`
5. `supabase/migrations/0005_phase5_academic_records.sql`
6. `supabase/migrations/0006_phase6_analytics_risk.sql`
7. `supabase/migrations/0007_phase6_prediction_details.sql`
8. `supabase/migrations/0008_phase7_interventions_reports.sql`
9. `supabase/migrations/0009_phase8_notifications_email.sql`
10. `supabase/migrations/0010_phase9_demo_data_rls.sql`

---

## 5. Edge Functions & Email Configuration

Set secrets in Supabase Edge Functions (never in frontend files):

```powershell
npx supabase login
npx supabase link --project-ref <your-project-ref>
npx supabase secrets set RESEND_API_KEY=re_xxxxxxxxx RESEND_FROM_EMAIL="SmartEdu <noreply@yourdomain.com>"
# Or configure server-side SMTP fallback:
# npx supabase secrets set SMTP_HOST=smtp.gmail.com SMTP_PORT=465 SMTP_USER=you@domain.com SMTP_PASS=app_password SMTP_FROM="SmartEdu <you@domain.com>"
npx supabase functions deploy send-assignment-email
npx supabase functions deploy create-faculty-account
```

---

## 6. Role Descriptions

- **HOD:** Full department control, faculty provisioning & assignments, academic submission approvals, verified grading & risk threshold configuration, audit logs, email history & retries, demo data management.
- **Admin:** Student management (CRUD & CSV/Excel import/export), authorized faculty & subject/section/year management, permitted reports, and isolated demo data management. Cannot bypass HOD-only approvals, grading rules, or audit logs.
- **Faculty:** Scoped strictly by PostgreSQL RLS to their assigned subjects, sections, and semesters. Can enter attendance/marks, save drafts, submit for approval, view assigned student analytics, and manage their own interventions.

---

## 7. Demo Data Management

Authorized HOD and Admin users can generate and delete synthetic student batches from **Demo Data** (`/demo-data`).
- Every synthetic record is flagged `is_demo = true` and linked to a `demo_batch_id`.
- Official dashboards, risk evaluations, and reports filter `is_demo = false` so demo data is never mixed with genuine college records.
- Deleting a demo batch removes only records matching that `demo_batch_id` and `is_demo = true`.

---

## 8. Local Development & Production Commands

```powershell
# Start local development server
npm run dev

# Type-check and build production bundle
npm run build

# Run linter
npm run lint

# Run calculation & risk engine unit tests
node --test src/lib/academicCalc.test.ts src/lib/riskEngine.test.ts
```

---

## 9. Deployment Preparation (Vercel / Netlify)

SmartEdu is a Vite + React Single-Page Application (SPA) with `vercel.json` configured for client-side route rewrites (`/(.*) -> /index.html`).

1. Push `c:\PROJECTS\smartedu` to a GitHub repository.
2. Import the repository into **Vercel** (Framework Preset: **Vite**, Build Command: `npm run build`, Output Directory: `dist`).
3. Add **Environment Variables** in Vercel Project Settings:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
4. In **Supabase → Authentication → URL Configuration**, add your production Vercel URL to **Site URL** and **Redirect URLs** (`https://your-app.vercel.app/**`).
5. Ensure all 10 SQL migrations (`0001`–`0010`) and Edge Functions (`send-assignment-email`, `create-faculty-account`) are applied/deployed in Supabase.

---

## 10. Known Limitations & Manual Configuration

- **Database & Edge Functions:** Migrations `0001`–`0010` and Edge Functions must be applied in your Supabase project before live auth, CRUD, and email sending work.
- **VTU Grading Rules:** Official grade boundaries and pass criteria are not pre-seeded; HOD must configure and verify them in **Grading Rules** (`/grading-config`) before SGPA/CGPA auto-calculate.
- **Email Delivery:** Requires `RESEND_API_KEY` + `RESEND_FROM_EMAIL` (or `SMTP_*` secrets) set in Supabase Edge Function secrets.
- **Risk Prediction:** Uses an explainable, configurable rule-based scoring engine (not a trained ML model).
