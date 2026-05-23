# API Reference

All routes are mounted under `/api/v1`. Most require authentication via Clerk cookies. The `withAuth` middleware wrapper guarantees that the caller is authenticated and provides `auth.user` to the handler.

## 1. Authentication
- `GET /auth/me`
  - **Auth Required**: Yes
  - **Returns**: Current user details, roles, and session info.

## 2. Customer Routes

### Addresses
- `GET /me/addresses` -> List user's saved addresses.
- `POST /me/addresses` -> Create a new address.
- `PUT /me/addresses/[id]` -> Edit existing address.
- `DELETE /me/addresses/[id]` -> Soft delete an address.

### Measurements
- `GET /me/measurements` -> List user's measurement profiles.
- `POST /me/measurements` -> Create a new profile based on a template.
- `GET /me/measurements/[id]` -> Get details of a specific profile (including values).
- `PUT /me/measurements/[id]` -> Update a profile and its values.

### Orders
- `GET /me/orders` -> List user's order history.
- `GET /orders/[id]` -> View specific order details, items, and status tracking.

## 3. Order Processing & Payments

- `POST /orders/ready-made`
  - **Purpose**: Checkout endpoint for creating standard e-commerce orders.
  - **Payload**: Items, quantity, total amounts, address ID, payment method (`cod` or `razorpay`).
  
- `POST /orders/service-request`
  - **Purpose**: Submitting alteration or repair requests.
  - **Payload**: Service type, garment details, issue description, address ID.

- `POST /orders/[id]/approve-quote`
  - **Purpose**: Accepts an admin-generated quote.
  - **Action**: Transitions OrderServiceRequest to `clientAccepted: true` if COD. If Razorpay, triggers payment intent creation.

- `POST /payments/razorpay/verify`
  - **Purpose**: Verifies Razorpay payment signatures from the client.
  - **Action**: Secures transaction in database, updates Order to `paid`, and finalizes quote approvals for service requests.

## 4. Admin Routes
*(All admin routes require `super_admin` role validation)*

- `GET /admin/orders/[id]` -> Full detailed view of any order.
- `GET /admin/products` -> List products for catalog management.
- `GET /admin/products/[id]` -> Product details.
- `GET /admin/measurement-templates` -> Manage global measurement requirements.
