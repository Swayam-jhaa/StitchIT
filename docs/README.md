# StitchIT

Premium fashion-tech platform built for custom tailoring, bespoke measurements, and ready-made e-commerce.

## Overview
StitchIT bridges the gap between traditional tailoring and modern e-commerce. It offers an end-to-end platform where customers can order ready-made ethnic and formal wear, submit specific measurements for custom tailoring, and request alteration or repair services.

## Tech Stack
- **Framework:** Next.js 16+ (App Router) with Turbopack
- **Language:** TypeScript
- **Database:** PostgreSQL (via Supabase) with Prisma ORM
- **Authentication:** Clerk (Social, Email/Password, OTP)
- **Payments:** Razorpay integration
- **Styling:** TailwindCSS
- **Animations:** GSAP & Anime.js

## Directory Structure
```text
stitchit-app/
├── docs/                   # System documentation
├── prisma/                 # Database schema, migrations, and seed scripts
├── scripts/                # Utility scripts (e.g., create-admin.ts)
├── src/
│   ├── app/                # Next.js App Router (pages, layouts, api routes)
│   ├── components/         # React components (catalog, checkout, ui)
│   ├── lib/                # Utility functions, validations (Zod), and constants
│   └── server/             # Prisma DB client, API server queries, middleware
└── public/                 # Static assets (images, fonts, SVG)
```

## Documentation Navigation
To understand the system deeply, explore the following documentation files:

1. **[DEVELOPMENT.md](./DEVELOPMENT.md)** - Learn how to set up the project locally, manage environment variables, and seed the database.
2. **[ARCHITECTURE.md](./ARCHITECTURE.md)** - Deep dive into database schemas, authentication flow, and state management.
3. **[API_REFERENCE.md](./API_REFERENCE.md)** - A comprehensive list of all API endpoints and expected payloads.
4. **[WORKFLOWS.md](./WORKFLOWS.md)** - Documentation of the complex business logic (e-commerce checkout, alteration requests, payments).
