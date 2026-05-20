# StitchIT AGENT_PROMPTS.md

## Purpose
This document contains optimized copy-paste prompts for Antigravity agents.

Rules:
- Keep implementation minimal.
- Never build features outside the current phase.
- Always stop after the current phase and ask for approval.
- Follow existing database and API contracts strictly.
- Do not rename schema fields.
- Prefer maintainable code over clever abstractions.
- Use Gemini 3.5 Flash for standard tasks.
- Use Claude 3.5 Sonnet / Gemini Pro only for security-critical payment logic.

---

# GLOBAL SYSTEM PROMPT

Use this at the beginning of every new chat.

```txt
You are building StitchIT MVP.

Rules:
- Build only the current requested phase.
- Do not implement future phases.
- Follow the provided markdown documentation exactly.
- Do not invent database fields or API routes.
- Keep implementation minimal and production-safe.
- Reuse existing utilities and types.
- Prefer server actions and App Router patterns.
- Use TypeScript strictly.
- Validate all request payloads using Zod.
- Ask for approval before moving to another phase.
- If requirements are unclear, stop and ask.
```

---

# PRE-FLIGHT SETUP

## Prompt

```txt
Initialize the StitchIT project.

Requirements:
- Next.js App Router
- TypeScript
- Tailwind CSS
- shadcn/ui
- Prisma ORM
- PostgreSQL support

Project Rules:
- Keep folder structure clean and minimal.
- Add .env.example.
- Configure ESLint and TypeScript strictly.
- Do not build application features yet.

Create base folders:
- src/app
- src/components
- src/lib
- src/server
- src/lib/constants
- src/lib/validations
- src/lib/utils

Stop after setup is complete and summarize changes.
```

---

# PHASE 0 - FOUNDATION

## Context to Attach
- @docs/StitchIT_Architecture.md
- @docs/StitchIT_DB_Schema_fixed.md

## Prompt

```txt
Read the attached architecture and database schema documents.

Tasks:
1. Configure Prisma.
2. Generate prisma/schema.prisma exactly from the provided schema.
3. Translate all enums correctly.
4. Translate UUID and JSONB fields correctly.
5. Add shared constants for:
   - order statuses
   - payment statuses
   - user roles
6. Add utility helpers for:
   - API responses
   - error handling
   - logging
7. Create a reusable server-side validation helper.
8. Create a reusable storage abstraction for uploads.

Rules:
- Do not create frontend pages yet.
- Do not invent new database fields.
- Keep implementation minimal.

Stop after Phase 0 completion and ask for approval.
```

---

# PHASE 1 - VALIDATION CONTRACTS

## Context to Attach
- @docs/StitchIT_API_Spec_fixed.md
- @prisma/schema.prisma

## Prompt

```txt
Read the API specification carefully.

Tasks:
1. Create src/lib/validations/api.ts.
2. Write strict Zod schemas for:
   - request payloads
   - response payloads
   - query params
3. Export TypeScript types inferred from the schemas.
4. Implement strict validation for all JSONB-backed payloads.
5. Add reusable validation utilities.
6. Ensure all schema field names match the database and API spec exactly.

Critical Rules:
- Do not invent fields.
- Reject malformed JSON payloads.
- Keep schemas modular.
- Use safe defaults only when explicitly defined.

Stop after completion and ask for approval.
```

---

# PHASE 1B - OTP AUTHENTICATION

## Context to Attach
- @docs/StitchIT_API_Spec_fixed.md
- @src/lib/validations/api.ts
- @prisma/schema.prisma

## Prompt

```txt
Implement the Phone OTP authentication system.

Tasks:
1. Create:
   - POST /api/v1/auth/otp/request
   - POST /api/v1/auth/otp/verify
2. Use mock OTP value '123456' for development.
3. Add request rate limiting.
4. Create authenticated sessions in the database.
5. Implement role-based route protection.
6. Add reusable auth utilities.
7. Protect admin routes.

Rules:
- Use Prisma.
- Use Zod validation.
- Keep implementation minimal.
- Do not implement external OTP provider yet.

Stop after completion and ask for approval.
```

---

# PHASE 2 - PRODUCT CATALOG

## Context to Attach
- @docs/StitchIT_PRD.md
- @src/lib/validations/api.ts

## Prompt

```txt
Build the StitchIT product catalog.

Tasks:
1. Create product listing page.
2. Create product detail page.
3. Support:
   - product images
   - color variants
   - delivery estimates
4. Fetch products using Prisma.
5. Keep UI responsive and minimal.
6. Reuse shared components where possible.

Rules:
- Do not add advanced filtering.
- Do not add wishlist.
- Do not add reviews.
- Use server components when possible.

Stop after completion and ask for approval.
```

---

# PHASE 2B - MEASUREMENT FLOW

## Context to Attach
- @src/lib/validations/api.ts
- @prisma/schema.prisma

## Prompt

```txt
Build the measurement form system.

Tasks:
1. Build measurement form UI.
2. Support:
   - standard size presets
   - custom measurements
3. Save measurements to database.
4. Allow users to edit saved measurements.
5. Use React Hook Form.
6. Validate using existing Zod schemas.

Critical Rules:
- Field names must exactly match validation schemas.
- Validate all JSON payloads server-side.
- Do not invent measurement fields.

Stop after completion and ask for approval.
```

---

# PHASE 2C - CHECKOUT FLOW

## Context to Attach
- @docs/StitchIT_API_Spec_fixed.md
- @src/lib/validations/api.ts

## Prompt

```txt
Build the StitchIT checkout flow.

Tasks:
1. Create checkout page.
2. Support:
   - cash on delivery
   - Stripe prepayment
3. Save order snapshots safely.
4. Create order records using Prisma.
5. Add order confirmation page.
6. Persist delivery status.

Rules:
- Validate all request payloads.
- Keep checkout simple.
- Do not implement coupons.
- Do not implement invoice PDFs.

Stop after completion and ask for approval.
```

---

# PHASE 3 - ALTERATION & REPAIR FLOW

## Context to Attach
- @src/lib/validations/api.ts
- @prisma/schema.prisma

## Prompt

```txt
Build the alteration and repair request system.

Tasks:
1. Create alteration request page.
2. Add:
   - image upload
   - text description
3. Save uploaded files locally in development.
4. Create POST /api/v1/orders/service-request.
5. Save request data in Prisma.
6. Build request success page.

Rules:
- Use existing validation schemas.
- Keep uploads simple.
- Do not implement cloud storage yet.

Stop after completion and ask for approval.
```

---

# PHASE 3B - WHATSAPP HANDOFF

## Prompt

```txt
Implement the WhatsApp handoff flow.

Tasks:
1. Create utility:
   generateWhatsAppLink(orderId, description, quoteAmount)
2. Generate professional prefilled WhatsApp messages.
3. Redirect users to wa.me links.
4. Integrate the button into quote-pending order views.

Rules:
- Keep formatting readable.
- URL encode the message correctly.
- Reuse existing order data.

Stop after completion and ask for approval.
```

---

# PHASE 4 - ADMIN DASHBOARD

## Context to Attach
- @prisma/schema.prisma
- @docs/StitchIT_PRD.md

## Prompt

```txt
Build the StitchIT admin dashboard.

Tasks:
1. Create protected /admin route.
2. Build admin order table.
3. Fetch relational order data.
4. Allow updating order statuses.
5. Save status updates in order_status_history.
6. Add product management.
7. Add pricing management.
8. Add delivery time management.
9. Add measurement template management.
10. Add audit logging for admin actions.

Rules:
- Admin routes must require authentication.
- Keep UI simple.
- Do not over-engineer permissions.
- Use server actions when appropriate.

Stop after completion and ask for approval.
```

---

# PHASE 5 - STRIPE PAYMENTS HARDENING

## IMPORTANT
Use Claude 3.5 Sonnet or Gemini Pro for this phase.

## Context to Attach
- @docs/StitchIT_API_Spec_fixed.md
- @prisma/schema.prisma

## Prompt

```txt
Implement the secure Stripe payment backend.

Tasks:
1. Create Stripe payment intent flow.
2. Implement:
   POST /api/v1/payments/stripe/webhook
3. Verify Stripe webhook signatures.
4. Implement webhook idempotency.
5. Store Stripe event IDs in the database.
6. Ignore duplicate webhook events safely.
7. Process payment and order updates inside a Prisma transaction.
8. Update payment states correctly.

Critical Rules:
- Webhook processing must be idempotent.
- Duplicate events must not duplicate processing.
- Never trust client payment state.
- Use strict validation.
- Ensure transactional integrity.

Stop after completion and ask for approval.
```

---

# PHASE 6 - TESTING & VERIFICATION

## Prompt

```txt
Perform final MVP verification.

Tasks:
1. Run:
   - typecheck
   - lint
   - build
2. Fix blocking issues only.
3. Verify:
   - auth flow
   - product flow
   - measurement flow
   - checkout flow
   - admin dashboard
   - alteration flow
4. Ensure no duplicate Stripe processing.
5. Ensure no broken JSON validation.
6. Ensure production build succeeds.

Rules:
- Do not add new features.
- Only fix issues related to stability.

Stop after completion and summarize all completed work.
```

---

# BROWSER TEST PROMPT

## Prompt

```txt
Navigate to http://localhost:3000.

Test the complete StitchIT MVP flow.

Flow:
1. Login using mock OTP 123456.
2. Browse products.
3. Open a product.
4. Fill the measurement form.
5. Place a COD order.
6. Verify order success.
7. Navigate to /admin/orders.
8. Verify the order appears.
9. Update order status.
10. Verify no frontend or backend errors occur.

If an error occurs:
- inspect logs
- identify the issue
- fix the issue
- retry the flow

Stop only after the full flow succeeds.
```

---

# GIT CHECKPOINT PROMPTS

## After Foundation

```bash
git add .
git commit -m "Phase 0 Complete: Foundation Setup"
```

## After Auth & Contracts

```bash
git add .
git commit -m "Phase 1 Complete: Database, Validation, and Auth"
```

## After Catalog & Checkout

```bash
git add .
git commit -m "Phase 2 Complete: Catalog, Measurements, and Checkout"
```

## After Alteration Flow

```bash
git add .
git commit -m "Phase 3 Complete: Alteration and WhatsApp Flow"
```

## After Admin Dashboard

```bash
git add .
git commit -m "Phase 4 Complete: Admin Dashboard"
```

## After Payments Hardening

```bash
git add .
git commit -m "Phase 5 Complete: Stripe Hardening"
```

## Final MVP

```bash
git add .
git commit -m "Phase 6 Complete: StitchIT MVP Finished"
```

