# StitchIT — Premium Custom Tailoring & Apparel Platform

StitchIT is a modern, responsive web application for a custom-tailoring and luxury apparel service. Clients can browse custom designs, order ready-made premium products, schedule alteration services, manage physical measurements, and track order quotes, approvals, and payments in real time.

---

## 🚀 Tech Stack

- **Framework**: [Next.js](https://nextjs.org/) (App Router, React 19)
- **Language**: TypeScript
- **Database**: PostgreSQL (Prisma ORM) — *Supabase is highly recommended for hosting*
- **Authentication**: [Clerk](https://clerk.com/) (User accounts, profiles, and roles)
- **Payment Gateway**: [Razorpay](https://razorpay.com/) (Indian local payments)
- **Styling**: Tailwind CSS (v4)
- **Runtime & Deployment**: Node.js v18+, Vercel, Supabase

---

## 🛠️ Prerequisites

Ensure you have the following setup before running the application:
1. **Node.js**: `v18.x` or higher installed.
2. **PostgreSQL Database**: A running database instance. [Supabase](https://supabase.com) is recommended for its quick setup, reliability, and built-in connection pooler.
3. **Clerk Project**: A free account on Clerk for authentication.
4. **Razorpay Dashboard**: A Razorpay account in test/live mode.

---

## ⚡ Quick Start Guide

Follow these steps to run the project locally on your machine:

### 1. Clone & Install Dependencies
Clone the repository and install the npm packages:
```bash
git clone <repository-url>
cd stitchit-app
npm install
```

### 2. Configure Environment Variables
Copy the configuration template and create your environment files:
```bash
cp .env.example .env.local
cp .env.example .env
```
Open `.env.local` and fill in your connection strings and API keys from Supabase, Clerk, and Razorpay. *(Note: Ensure `DATABASE_URL` is populated in both `.env` and `.env.local` files so Prisma CLI can locate it).*

### 3. Initialize the Database
Sync your schema definition with your PostgreSQL database and generate the Prisma Client:
```bash
npx prisma generate
npx prisma db push
```

### 4. Seed Initial Data
Populate the database with predefined custom apparel categories, ready-made products, and standardized measurement templates:
```bash
npx prisma db seed
```

### 5. Create a Super Admin Account
To access the Admin panel at `/admin`, you must register a user account with the `super_admin` role. We provide a CLI utility script to directly register a secure admin account in your Clerk project and sync it to your database:
```bash
npx tsx scripts/create-admin.ts your-admin-email@stitchit.com YourSecurePassword123!
```
*(If Clerk is in test mode, the email should end with `+clerk_test@<domain>` to bypass real OTP validation. In developer test mode, Clerk's mock OTP code is `424242`).*

### 6. Run the Local Development Server
Launch the development server:
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser to view the application.

---

## 📂 Project Structure

```
stitchit-app/
├── docs/                 # Guides & technical design docs
├── prisma/               # Schema, migrations, and seed script
├── public/               # Static assets & user upload folder
├── scripts/              # Setup, admin generation & verify scripts
├── src/
│   ├── app/              # Next.js App Router (Pages, APIs, layouts)
│   ├── components/       # Shared React UI components
│   ├── lib/              # Utils, validations, constants
│   └── server/           # Server queries, DB logic & integrations
└── package.json          # Node dependencies and build scripts
```

---

## 🎛️ Available Scripts

- `npm run dev` — Starts the development server with Turbopack.
- `npm run build` — Builds the application for production.
- `npm start` — Starts the production build server locally.
- `npm run lint` — Runs ESLint checks on the codebase.
- `npx prisma studio` — Opens a local web GUI to view and edit database rows directly.

---

## ⚙️ Environment Variables Reference

| Variable Name | Description | Required / Optional |
|---|---|---|
| `DATABASE_URL` | PostgreSQL connection URL (e.g., `postgresql://...`) | **Required** |
| `NEXT_PUBLIC_APP_URL` | The hosting URL (e.g., `http://localhost:3000`) | **Required** |
| `NODE_ENV` | Environment type (`development` or `production`) | **Required** |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Clerk publishable key | **Required** |
| `CLERK_SECRET_KEY` | Clerk secret key | **Required** |
| `NEXT_PUBLIC_CLERK_SIGN_IN_URL` | Sign in page routing redirect | **Required** |
| `NEXT_PUBLIC_CLERK_SIGN_UP_URL` | Sign up page routing redirect | **Required** |
| `RAZORPAY_KEY_ID` | Razorpay public key ID | **Required** |
| `RAZORPAY_KEY_SECRET` | Razorpay private secret | **Required** |
| `RAZORPAY_WEBHOOK_SECRET` | Secret to sign/validate Razorpay webhooks | **Required** |
| `NEXT_PUBLIC_WHATSAPP_NUMBER` | Customer care/consultation contact number | **Required** |

---

## 📞 Support & Documentation
- For detailed API details, check [docs/API_REFERENCE.md](file:///d:/Hacking/Projects/stitchit-app/docs/API_REFERENCE.md).
- For a full architectural guide, review [docs/ARCHITECTURE.md](file:///d:/Hacking/Projects/stitchit-app/docs/ARCHITECTURE.md).
- Detailed development guides are in [docs/DEVELOPMENT.md](file:///d:/Hacking/Projects/stitchit-app/docs/DEVELOPMENT.md).
