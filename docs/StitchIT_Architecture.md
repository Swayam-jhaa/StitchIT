# StitchIT Architecture

## 1. Architecture Goals

The architecture must:
- support a production-grade MVP
- stay simple enough to build quickly with AI-assisted coding
- be modular and maintainable
- support role-based admin access in a single app
- minimize unnecessary infrastructure
- keep business logic clear for future iteration
- support content editing without developer intervention
- support future expansion into more garment categories and operational features

The recommended approach is a single web application with separate customer and admin experiences behind role-based access control.

## 2. Recommended Stack

### Frontend
- Next.js with App Router
- TypeScript
- Tailwind CSS
- shadcn/ui or equivalent component primitives
- React Hook Form for forms
- Zod for validation
- TanStack Query or server actions depending on implementation style

### Backend
- Next.js server actions and route handlers for MVP, or
- NestJS / Express API if the client prefers a stricter backend boundary

For AI-driven development and lower credit usage, the simplest production-friendly path is:
- Next.js full-stack app
- API route handlers for server operations
- server actions for form submissions
- modular service layer for business logic

### Database
- PostgreSQL

Recommended ORM:
- Prisma

### Authentication
- Phone OTP authentication
- Session-based auth or JWT-backed session cookies
- Role-based access control

### File storage
- S3-compatible object storage or cloud storage service
- Store product images, upload images for alteration requests, banners, and design assets

### Payment
- Stripe

### Messaging
- WhatsApp click-to-chat or WhatsApp Business API integration
- Transactional messages can be added later if needed

### Hosting
- Vercel for frontend and full-stack deployment, or
- equivalent Node hosting if API complexity grows

### Admin
- Same codebase
- Admin routes protected by role
- Separate admin layout and navigation

## 3. System Overview

The system should be structured as one application with these logical areas:

- public customer website
- authenticated customer area
- admin dashboard
- shared API/services layer
- database
- object storage
- payment integration
- WhatsApp handoff integration

This avoids duplicate deployments and reduces maintenance overhead.

## 4. High-Level Flow

### Public browsing flow
- user opens website
- sees banners, categories, featured designs
- selects a product
- reviews variant options
- signs in if not already authenticated
- enters measurement data
- checks out

### Alteration/fixing flow
- user logs in
- opens alteration page
- uploads images and query
- submits request
- system stores request in DB
- system redirects to a request submitted page
- user follows up on WhatsApp
- client handles quote and acceptance manually

### Admin flow
- admin logs in
- admin updates product catalog
- admin updates pricing and delivery times
- admin updates content and banners
- admin updates order status
- admin manages quote-based requests manually if needed

## 5. Recommended Application Structure

Use a single monorepo-style app structure even if the deployment is a single app.

Example top-level structure:

```text
stitchit/
  app/
    (public)/
    (auth)/
    (customer)/
    (admin)/
    api/
  components/
  features/
  lib/
  server/
  prisma/
  public/
  types/
  config/
```

### Suggested domain folders
- `features/auth`
- `features/catalog`
- `features/measurements`
- `features/orders`
- `features/alteration-requests`
- `features/content`
- `features/admin`
- `features/payments`
- `features/notifications`
- `features/reviews`

This structure helps AI-generated code stay organized and reduces cross-file confusion.

## 6. Role-Based Access Control

### Roles
- `SUPER_ADMIN`
- `FINANCE`
- `CONTENT_EDITOR`
- `CUSTOMER`

### Permissions summary
#### Super admin
- full access to all modules
- user management
- role assignment
- pricing edits
- status edits
- content edits
- order management
- payment verification
- configuration changes

#### Finance
- edit price fields
- edit quote fields
- review payment-related data
- optionally manage refund workflow

#### Content editor
- manage catalog content
- manage banners
- manage product assets
- manage public text and pages

#### Customer
- browse catalog
- save measurements
- place orders
- upload alteration requests
- view status updates
- rate delivered orders
- submit refund request via WhatsApp route

## 7. Core Modules

## 7.1 Authentication module
Responsibilities:
- phone OTP login
- create or fetch user by phone number
- manage sessions
- protect authenticated routes
- assign default customer role

Implementation notes:
- use OTP service abstraction so provider can change later
- keep auth logic separate from business logic
- do not mix phone verification into order services

Recommended entities:
- `User`
- `OtpRequest`
- `Session`

## 7.2 User profile module
Responsibilities:
- store customer profile data
- save one measurement profile for MVP
- store addresses
- store order history
- store ratings history

Recommended entities:
- `User`
- `CustomerProfile`
- `Address`
- `SavedMeasurementProfile`

## 7.3 Catalog module
Responsibilities:
- list categories
- manage design products
- manage variants
- manage placeholder or uploaded images
- manage product metadata

Recommended entities:
- `Category`
- `Product`
- `ProductVariant`
- `ProductImage`
- `ProductAttribute`
- `PriceHistory`

Catalog should support:
- women’s products first
- men’s support later
- placeholder categories until client uploads final assets
- color variants initially
- future expansion to more variant fields

## 7.4 Measurement module
Responsibilities:
- store measurement templates
- support standard size presets
- support custom measurements
- map templates to product types

Recommended entities:
- `MeasurementTemplate`
- `MeasurementField`
- `MeasurementPreset`
- `UserMeasurementProfile`
- `ProductMeasurementMapping`

Implementation note:
- templates should be configurable by admin
- forms should be generated from template definitions
- standard presets should prefill values but remain editable if needed

## 7.5 Order module
Responsibilities:
- create orders
- attach product selection
- attach measurement data
- attach shipping/delivery info
- store order stages
- store payment state
- store notes and customer actions

Recommended entities:
- `Order`
- `OrderItem`
- `OrderStatusHistory`
- `OrderAddressSnapshot`
- `OrderMeasurementSnapshot`

Two distinct order paths should exist:
1. ready-made stitched clothing orders
2. alteration/fixing requests

### Ready-made order
- product selected
- measurements selected
- checkout completed
- status tracked by four customer-visible states

### Alteration/fixing order
- image upload request
- query submission
- WhatsApp follow-up
- quote handled manually
- optional later conversion into a formal order record

## 7.6 Alteration request module
Responsibilities:
- accept photo uploads
- store query text
- store issue metadata
- create request record
- route customer to WhatsApp

Recommended entities:
- `AlterationRequest`
- `AlterationRequestImage`
- `AlterationRequestStatus`

Recommended statuses:
- `SUBMITTED`
- `WHATSAPP_FOLLOWUP_PENDING`
- `QUOTE_SHARED`
- `ACCEPTED`
- `REJECTED`
- `CONVERTED_TO_ORDER`
- `CLOSED`

Customer-facing UX can remain simple while backend stays more expressive.

## 7.7 Payment module
Responsibilities:
- handle Stripe checkout
- optionally support COD flag
- store payment records
- associate payments with orders

Recommended entities:
- `Payment`
- `PaymentEvent`
- `RefundRequest`

Payment states:
- `PENDING`
- `PAID`
- `FAILED`
- `COD_PENDING`
- `REFUND_REQUESTED`
- `REFUNDED`

For MVP:
- keep alteration/fixing quote payments outside automatic flow unless the business explicitly decides otherwise
- handle refund requests through WhatsApp routing rather than full automation

## 7.8 Order status module
Customer should only see:
- pickup date
- under stitching
- out for delivery
- delivered

Internal system may also store:
- created
- accepted
- payment pending
- payment confirmed
- on hold
- cancelled

Suggested internal status model:
- `ORDER_PLACED`
- `PICKUP_SCHEDULED`
- `UNDER_STITCHING`
- `OUT_FOR_DELIVERY`
- `DELIVERED`
- `CANCELLED`

Use status history table to preserve auditability.

## 7.9 WhatsApp module
Responsibilities:
- generate WhatsApp deep links
- prefill text with order/request context
- direct users to business contact

Use cases:
- alteration/fixing follow-up
- refund requests
- quote discussion
- manual escalation

Recommended approach:
- initial MVP can use simple click-to-chat links
- if API integration is later needed, wrap it behind a messaging service interface

## 7.10 CMS module
Responsibilities:
- homepage sections
- banners
- featured cards
- static pages
- FAQs
- contact page copy
- footer links
- about page content
- policy text

Recommended entities:
- `CmsPage`
- `CmsSection`
- `Banner`
- `FaqItem`
- `FooterLink`

Content editor should be able to edit these fields without touching code.

## 7.11 Reviews module
Responsibilities:
- store ratings after delivery
- optionally store text reviews
- associate review with order and product

Recommended entities:
- `Review`

## 7.12 Admin module
Responsibilities:
- manage catalog
- manage variants
- manage templates
- manage pricing
- manage delivery times
- manage content
- manage orders
- manage customer requests
- manage roles

Admin should use a separate layout with:
- sidebar navigation
- data tables
- detail drawers/pages
- edit forms
- secure route guards

## 8. Suggested Database Model

Below is a practical MVP schema direction.

### Core tables
- `users`
- `sessions`
- `otp_requests`
- `roles`
- `user_roles`

### Customer data
- `customer_profiles`
- `addresses`
- `saved_measurement_profiles`

### Catalog data
- `categories`
- `products`
- `product_variants`
- `product_images`
- `product_attributes`

### Measurement data
- `measurement_templates`
- `measurement_fields`
- `measurement_presets`
- `product_measurement_mappings`

### Order data
- `orders`
- `order_items`
- `order_status_history`
- `order_measurement_snapshots`
- `order_address_snapshots`

### Alteration data
- `alteration_requests`
- `alteration_request_images`

### Payment data
- `payments`
- `refund_requests`

### Content data
- `cms_pages`
- `cms_sections`
- `banners`
- `faq_items`

### Feedback data
- `reviews`

### Audit data
- `audit_logs`

## 9. API Design Direction

The API should be organized by domain, not by random endpoints.

### Example route groups
- `/api/auth`
- `/api/users`
- `/api/catalog`
- `/api/products`
- `/api/measurements`
- `/api/orders`
- `/api/alteration-requests`
- `/api/payments`
- `/api/reviews`
- `/api/admin`
- `/api/cms`

### Suggested core endpoints
- `POST /api/auth/request-otp`
- `POST /api/auth/verify-otp`
- `GET /api/catalog`
- `GET /api/products/:id`
- `POST /api/measurements/profile`
- `POST /api/orders`
- `GET /api/orders`
- `PATCH /api/admin/orders/:id/status`
- `POST /api/alteration-requests`
- `POST /api/payments/stripe/checkout`
- `POST /api/reviews`
- `PATCH /api/admin/products/:id`
- `PATCH /api/admin/cms/pages/:slug`

Keep APIs thin and push business logic into service modules.

## 10. Frontend Architecture

### Page groups
#### Public
- home
- category listing
- product detail
- alteration/fixing request
- about
- FAQ
- contact
- login

#### Customer
- dashboard
- profile
- saved measurements
- orders
- reviews
- address book

#### Admin
- dashboard
- products
- categories
- measurements
- orders
- alteration requests
- pricing
- content management
- users and roles

### UI principles
- mobile-first
- simple checkout flow
- clean forms for measurement input
- clear distinction between ready-made order and alteration request
- minimal customer status display

## 11. State Management

Use lightweight state management only where needed.

Recommended:
- server state via query hooks or server actions
- local form state via React Hook Form
- authentication state via session
- admin filters and search via URL params

Avoid:
- heavy global state libraries unless necessary
- duplicated source-of-truth data

## 12. File Upload Strategy

Use object storage for:
- product images
- alteration request uploads
- banners
- CMS images

Requirements:
- validate file type
- limit file size
- store metadata in DB
- return public or signed URLs depending on asset type

For alteration requests, images should be associated with the request record.

## 13. Validation Strategy

Use schema validation at multiple layers:
- frontend form validation
- backend request validation
- database constraints

Important validations:
- phone number format
- OTP expiry
- measurement value ranges
- required product variant selection
- file upload type and size
- order address completeness

## 14. Security Considerations

- secure OTP flow
- role-based authorization for admin routes
- protect sensitive customer data
- validate file uploads
- use signed cookies or secure tokens
- prevent unauthorized access to order data
- log admin actions for traceability

## 15. Observability and Logging

Minimum recommended logs:
- authentication events
- order creation
- payment success/failure
- alteration request submission
- admin status updates
- content updates
- refund request routing

Minimum metrics:
- order count
- conversion rate
- payment success rate
- request submission count
- admin action count
- WhatsApp handoff clicks

## 16. Deployment Plan

### MVP deployment
- single production web app
- managed database
- managed file storage
- environment variables for secrets
- CI/CD through GitHub or equivalent

### Environments
- local
- staging
- production

### Recommended release strategy
- build in modules
- seed placeholder catalog content
- test all flows before launch
- launch with manual admin control for quote-based items

## 17. AI-Friendly Development Strategy

Since most code will be generated through AI, the architecture should be optimized for:
- one responsibility per module
- simple naming
- explicit types
- reusable service functions
- small, composable components
- clear database relationships
- minimal hidden logic
- strong separation between UI and domain logic

This reduces hallucinated code structure, duplicate models, and inconsistent field names.

## 18. Technical Risks

- category list not finalized before catalog setup
- measurement schema changes after launch
- quote-based requests requiring manual handling discipline
- payment edge cases for COD and refund routing
- admin role confusion if permissions are too broad
- WhatsApp-based workflow not being fully auditable if not logged properly

## 19. Architecture Summary

Best fit for StitchIT MVP:
- single Next.js web app
- TypeScript
- PostgreSQL + Prisma
- role-based admin inside the same app
- OTP login
- Stripe for prepaid orders
- WhatsApp routing for alteration/fixing and refund support
- configurable measurement templates
- CMS-backed content management
- simple four-stage customer order status model

The architecture should be practical, production-ready, and easy for an AI-assisted build pipeline to maintain without turning into a digital junk drawer.
