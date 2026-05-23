# Architecture & Core Concepts

## 1. Authentication (Clerk + Prisma)
We use Clerk to handle all authentication (login UI, OTPs, password recovery, social logins). However, because we need to link users to Orders, Measurements, and specific Roles, we sync Clerk with our Prisma `User` table.

- **`src/server/auth.ts`**: Contains the `getAuthFromRequest()` helper. When any authenticated API endpoint is called, it verifies the Clerk token and looks up the user by `clerkId` in our database.
- **Lazy Syncing**: If a user logs in via Clerk but doesn't exist in our DB, `auth.ts` automatically intercepts the request, grabs their email/name from Clerk, and creates a new `User` record with the default `customer` role.
- **Roles**: Authorization is handled strictly via the Prisma `Role` table (e.g., `customer`, `super_admin`).

## 2. Database Schema (Prisma)
Our schema (`prisma/schema.prisma`) is heavily relational.

**Core Models:**
- `User` and `Role`: Authentication and authorization.
- `Product` and `ProductVariant`: The catalog. Products can be linked to a `MeasurementTemplate`.
- `MeasurementTemplate` & `MeasurementTemplateField`: Defines what measurements are required for a product type (e.g., "Men's Suit" vs "Saree Blouse").
- `UserMeasurementProfile`: Saves a specific customer's measurements for a given template.
- `Order`, `OrderItem`, and `Payment`: E-commerce transaction records.
- `OrderServiceRequest`: Specifically handles alterations/repairs linked to an `Order`.

## 3. Global State Management (Cart)
We manage cart state globally without requiring a backend database cart. This is achieved via React Context and `localStorage`.

- **`src/components/providers/CartProvider.tsx`**: Wraps the application. It provides `useCart()` which exposes `cartItems`, `addToCart()`, `removeFromCart()`, and `clearCart()`.
- **Hydration Safety**: The context uses an `isMounted` flag to safely read from `localStorage` without causing React hydration mismatches on the server.
- **Drawer Integration**: Adding to the cart updates the state, which is instantly reflected in the `Navbar` badge and triggers the `CartDrawer` to slide open.

## 4. UI, Styling & Animation
- **TailwindCSS**: All standard styling, responsive design, and CSS variables are managed via Tailwind.
- **GSAP & Anime.js**: Used for complex micro-interactions (e.g., the shopping cart sliding in, list items staggering in the order view).
- **Client Components**: All interactive components are explicitly marked with `"use client";` at the top to ensure they render on the browser inside the Next.js App Router.
