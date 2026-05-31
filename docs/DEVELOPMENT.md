# Local Development & Setup Guide

This guide will help any new developer get the StitchIT environment running on their local machine.

## Prerequisites
- Node.js (v18 or higher)
- npm or yarn
- A PostgreSQL database (e.g., Supabase, Neon, or local Docker instance)

## 1. Environment Variables
Copy the `.env.example` file to create your local environment configurations.

```bash
cp .env.example .env.local
cp .env.example .env
```

Fill in the required fields inside `.env.local`:
- `DATABASE_URL`: Your Postgres connection string. For the easiest setup, we recommend creating a free PostgreSQL database on [Supabase](https://supabase.com).
- `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` & `CLERK_SECRET_KEY`: Get these from your Clerk Dashboard.
- `RAZORPAY_KEY_ID` & `RAZORPAY_KEY_SECRET`: Get these from your Razorpay Dashboard.
- `NEXT_PUBLIC_APP_URL`: The local URL of the app (e.g. `http://localhost:3000`).
- `NEXT_PUBLIC_WHATSAPP_NUMBER`: The WhatsApp number for customer queries (e.g. `919876543210`).

*(Note: Prisma explicitly requires `.env` to be present for the CLI to read the database URL, so ensure `DATABASE_URL` is set in the `.env` file as well).*


## 2. Database Initialization
Once your environment variables are set, install dependencies and sync the database schema:

```bash
npm install
npx prisma generate
npx prisma db push
```

## 3. Seeding Data
To populate the database with default Categories, Products, and Measurement Templates, run the seed script:

```bash
npx prisma db seed
```

## 4. Creating an Admin Account
To access the Admin Portal (`/admin`), you must have a user account with the `super_admin` role. 

We provide a utility script to bypass normal signup and directly inject a super admin account into your Clerk instance and Prisma database. Run the following command:

```bash
# If using test mode, ensure the email has the +clerk_test suffix
npx tsx scripts/create-admin.ts admin@stitchit.com YourSecurePassword123!
```

After running this, you can log in to the app. (If Clerk is in Development mode and prompts for an OTP, use `424242`).

## 5. Running the Application
Start the Next.js development server with Turbopack enabled:

```bash
npm run dev
```

The app will be available at [http://localhost:3000](http://localhost:3000).

## Helpful Commands
- **Open Prisma Studio**: `npx prisma studio` (Provides a local GUI to view and edit database rows).
- **Run Production Build**: `npm run build` followed by `npm start`.
