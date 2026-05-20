# StitchIT API Spec

## 1. Purpose

This document defines the API contract for StitchIT. It assumes:
- a single web application with customer and admin access
- phone OTP authentication
- PostgreSQL database
- Stripe payment support
- WhatsApp-based handoff for alteration and repair requests
- AI-assisted full-stack development with a clean, conventional REST design

## 2. API Standards

### Base URL
`/api/v1`

### Authentication
- Authenticated requests use an HTTP-only session cookie or an Authorization bearer token depending on implementation.
- For the recommended web MVP, use an HTTP-only session cookie after OTP verification.
- Admin routes require the same auth mechanism plus role checks.

### Response Format
Use a consistent JSON envelope.

Success:
```json
{
  "success": true,
  "data": {},
  "message": "Optional human-readable message"
}
```

Error:
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Measurement field missing",
    "details": []
  }
}
```

### Pagination
For list endpoints:
```json
{
  "data": [],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 120,
    "totalPages": 6
  }
}
```

### Common Error Codes
- `UNAUTHORIZED`
- `FORBIDDEN`
- `NOT_FOUND`
- `VALIDATION_ERROR`
- `CONFLICT`
- `RATE_LIMITED`
- `OTP_EXPIRED`
- `OTP_INVALID`
- `PAYMENT_FAILED`
- `ORDER_INVALID_STATE`
- `QUOTE_REQUIRED`
- `WHATSAPP_HANDOFF_REQUIRED`

## 3. Auth APIs

## 3.1 Request OTP
`POST /auth/otp/request`

### Body
```json
{
  "phone": "919999999999"
}
```

### Rules
- Normalize phone to a single format before storing.
- Rate-limit by phone and IP.
- Create OTP challenge with expiry.
- Return a generic success message even if the phone already exists.

### Response
```json
{
  "success": true,
  "message": "OTP sent successfully"
}
```

## 3.2 Verify OTP
`POST /auth/otp/verify`

### Body
```json
{
  "phone": "919999999999",
  "otp": "123456"
}
```

### Behavior
- Verify the OTP challenge.
- Create the user if the phone is new.
- Create a session.
- Set the session cookie.
- Return user profile and role.

### Response
```json
{
  "success": true,
  "data": {
    "user": {
      "id": "uuid",
      "fullName": "Customer Name",
      "phone": "919999999999",
      "role": "customer"
    }
  }
}
```

## 3.3 Logout
`POST /auth/logout`

### Behavior
- Revoke the active session.
- Clear cookie.

### Response
```json
{
  "success": true,
  "message": "Logged out successfully"
}
```

## 3.4 Current User
`GET /auth/me`

### Response
```json
{
  "success": true,
  "data": {
    "user": {
      "id": "uuid",
      "fullName": "Customer Name",
      "phone": "919999999999",
      "role": "customer"
    }
  }
}
```

## 4. Public Catalog APIs

## 4.1 List Categories
`GET /categories`

### Query
- `activeOnly=true|false`
- `parentId=<uuid>`

### Response
```json
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "name": "Suits",
      "slug": "suits",
      "parentId": null
    }
  ]
}
```

## 4.2 Get Category Tree
`GET /categories/tree`

Returns nested categories for homepage and filters.

## 4.3 List Products
`GET /products`

### Query
- `categoryId`
- `search`
- `featured=true|false`
- `status=active`
- `page`
- `limit`
- `sortBy=createdAt|price|popular`
- `sortOrder=asc|desc`

### Response Fields
- product summary
- first image
- min/max price
- delivery estimate
- featured flag
- available variants count

## 4.4 Product Detail
`GET /products/:slug`

### Response should include
- product core data
- category
- variants
- images
- measurement template summary
- delivery estimate
- pricing summary
- budget range if configured

### Sample Response
```json
{
  "success": true,
  "data": {
    "product": {
      "id": "uuid",
      "name": "Elegant Suit",
      "slug": "elegant-suit",
      "pricingType": "fixed",
      "basePrice": 2499,
      "deliveryDaysMin": 5,
      "deliveryDaysMax": 7
    },
    "variants": [],
    "images": [],
    "measurementTemplate": {
      "id": "uuid",
      "name": "Suit Template",
      "unit": "inch",
      "fields": []
    }
  }
}
```

## 4.5 Measurement Templates
`GET /measurement-templates`

`GET /measurement-templates/:slug`

Used by the customer UI for the measurement form.

## 5. Customer Measurement APIs

## 5.1 List My Measurement Profiles
`GET /me/measurements`

### Response
```json
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "profileName": "My Suit Measurements",
      "templateName": "Suit Template",
      "isDefault": true
    }
  ]
}
```

## 5.2 Create Measurement Profile
`POST /me/measurements`

### Body
```json
{
  "templateId": "uuid",
  "profileName": "My Suit Measurements",
  "isDefault": true,
  "values": [
    {
      "fieldKey": "bust",
      "valueNumber": 36
    }
  ]
}
```

### Rules
- Validate every field against the active template.
- Reject missing required fields.
- Store snapshots of field label and unit.

## 5.3 Update Measurement Profile
`PUT /me/measurements/:id`

## 5.4 Delete/Archive Measurement Profile
`DELETE /me/measurements/:id`

### Behavior
- Soft archive instead of hard delete.

## 5.5 Get Single Measurement Profile
`GET /me/measurements/:id`

## 6. Address APIs

## 6.1 List Addresses
`GET /me/addresses`

## 6.2 Create Address
`POST /me/addresses`

## 6.3 Update Address
`PUT /me/addresses/:id`

## 6.4 Delete Address
`DELETE /me/addresses/:id`

## 6.5 Set Default Address
`POST /me/addresses/:id/default`

## 7. Ready-Made Order APIs

## 7.1 Create Ready-Made Order
`POST /orders/ready-made`

### Body
```json
{
  "items": [
    {
      "productId": "uuid",
      "variantId": "uuid",
      "quantity": 1,
      "measurementProfileId": "uuid"
    }
  ],
  "addressId": "uuid",
  "paymentMethod": "stripe"
}
```

### Rules
- User must be authenticated.
- Validate that every selected product is active.
- Validate that the chosen measurement profile matches the product template.
- Snapshot product, variant, and measurement data into the order tables.
- Create payment intent if payment method is stripe.
- For COD, create order with pending payment.

### Response
```json
{
  "success": true,
  "data": {
    "orderId": "uuid",
    "orderNumber": "STITCH-000123",
    "paymentMethod": "stripe",
    "paymentStatus": "pending"
  }
}
```

## 7.2 List My Orders
`GET /me/orders`

### Query
- `status`
- `type`
- `page`
- `limit`

## 7.3 Order Detail
`GET /orders/:id`

### Access Rules
- Customer can only access their own orders.
- Admin can access any order.

### Response includes
- order summary
- item list
- measurement snapshot
- payment summary
- status history
- admin notes if allowed by role

## 7.4 Cancel Order
`POST /orders/:id/cancel`

### Body
```json
{
  "reason": "Changed my mind"
}
```

### Rules
- Allow only valid cancellation states defined by business logic.
- Write to order history.
- Update payment state according to payment policy.

## 7.5 Leave Rating After Delivery
`POST /orders/:id/rating`

### Body
```json
{
  "rating": 5,
  "comment": "Excellent work"
}
```

### Rules
- Only delivered orders can be rated.
- Overwrite policy should be explicit. Recommended: one rating per order with update allowed until admin locks it.

## 7.6 Refund Request Redirect
`POST /orders/:id/refund-request`

### Behavior
- Mark the order as refund requested.
- Generate a WhatsApp deep link or route payload.
- Return the URL for client-side redirection.

### Response
```json
{
  "success": true,
  "data": {
    "whatsappUrl": "https://wa.me/91XXXXXXXXXX?text=..."
  }
}
```

## 8. Alteration and Repair APIs

## 8.1 Create Alteration/Repair Request
`POST /orders/service-request`

### Body
```json
{
  "serviceType": "alteration",
  "itemType": "shirt",
  "issueType": "button repair",
  "description": "Need a button replaced and minor fitting fix",
  "addressId": "uuid",
  "paymentMethod": "cod",
  "photos": [
    "mediaAssetId-1",
    "mediaAssetId-2"
  ]
}
```

### Rules
- User must be authenticated.
- Uploaded photos must already exist in media assets or be uploaded in a separate step.
- Save the request.
- Mark the order as quote pending.
- Return a request submitted response.
- The next step is WhatsApp follow-up by the client.

### Response
```json
{
  "success": true,
  "data": {
    "orderId": "uuid",
    "orderNumber": "STITCH-000221",
    "nextStep": "Follow up on WhatsApp"
  }
}
```

## 8.2 Get Alteration/Repair Request Detail
`GET /orders/:id/service-request`

## 8.3 Admin Quote Update
`POST /admin/orders/:id/service-request/quote`

### Body
```json
{
  "quoteAmount": 450,
  "notes": "Includes pickup and stitching"
}
```

### Behavior
- Set quote shared timestamp.
- Mark order status as quote shared.
- Client follows up on WhatsApp.

## 8.4 Mark Quote Approved
`POST /admin/orders/:id/service-request/approve`

### Behavior
- Marks quote approved.
- Sets the order to pickup scheduled or quote approved depending on workflow.

## 9. Payment APIs

## 9.1 Create Stripe Payment Intent
`POST /payments/stripe/create-intent`

### Body
```json
{
  "orderId": "uuid"
}
```

### Rules
- Only for stripe orders.
- Amount must match server-side order total.
- Return client secret or equivalent Stripe payload.

## 9.2 Stripe Webhook
`POST /payments/stripe/webhook`

### Behavior
- Verify webhook signature.
- Update payment record.
- Update order payment status.
- Write audit log.

## 9.3 COD Confirmation
`POST /payments/cod/confirm`

### Admin-only endpoint
Marks COD order as payable on delivery or confirmed collected if required by workflow.

## 10. Order Status APIs

## 10.1 Update Order Status
`POST /admin/orders/:id/status`

### Body
```json
{
  "status": "under_stitching",
  "reason": "Started tailoring"
}
```

### Allowed Public Stages
- `pickup_scheduled`
- `under_stitching`
- `out_for_delivery`
- `delivered`

### Rules
- Must write to `order_status_history`.
- Must update timestamp columns on the `orders` table.
- Must reject invalid jumps if business rules require sequential status changes.

## 10.2 List Order Status History
`GET /orders/:id/history`

## 11. Admin Catalog APIs

## 11.1 Create Category
`POST /admin/categories`

## 11.2 Update Category
`PUT /admin/categories/:id`

## 11.3 Archive Category
`DELETE /admin/categories/:id`

## 11.4 Create Product
`POST /admin/products`

### Body includes
- name
- slug
- categoryId
- templateId
- pricingType
- base/min/max price
- delivery days
- budget range
- featured flag
- description
- images

## 11.5 Update Product
`PUT /admin/products/:id`

## 11.6 Archive Product
`DELETE /admin/products/:id`

## 11.7 Create Variant
`POST /admin/products/:id/variants`

## 11.8 Update Variant
`PUT /admin/variants/:id`

## 11.9 Delete Variant
`DELETE /admin/variants/:id`

## 11.10 Upload Product Media
`POST /admin/media/product`

## 12. Admin Measurement APIs

## 12.1 Create Measurement Template
`POST /admin/measurement-templates`

## 12.2 Update Measurement Template
`PUT /admin/measurement-templates/:id`

## 12.3 Add Template Field
`POST /admin/measurement-templates/:id/fields`

## 12.4 Update Template Field
`PUT /admin/measurement-template-fields/:id`

## 12.5 Create Preset
`POST /admin/measurement-templates/:id/presets`

## 12.6 Update Preset
`PUT /admin/measurement-presets/:id`

## 13. CMS APIs

## 13.1 Homepage Settings
`GET /cms/home`

`PUT /admin/cms/home`

Use this to manage:
- hero banners
- featured categories
- featured products
- reasons to trust StitchIT
- testimonials
- FAQ sections

## 13.2 Pages
`GET /pages/:slug`

`POST /admin/pages`

`PUT /admin/pages/:id`

## 13.3 Banners
`GET /banners`

`POST /admin/banners`

`PUT /admin/banners/:id`

`DELETE /admin/banners/:id`

## 13.4 FAQs
`GET /faqs`

`POST /admin/faqs`

`PUT /admin/faqs/:id`

`DELETE /admin/faqs/:id`

## 13.5 Testimonials
`GET /testimonials`

`POST /admin/testimonials`

`PUT /admin/testimonials/:id`

`DELETE /admin/testimonials/:id`

## 14. Business Settings APIs

## 14.1 Public Settings
`GET /settings/public`

Returns safe values such as:
- store name
- WhatsApp number
- service area info
- social links
- delivery promises visible to users

## 14.2 Admin Settings
`GET /admin/settings`

`PUT /admin/settings`

Used to edit:
- WhatsApp number
- price policy defaults
- delivery estimates
- budget ranges
- support info
- store hours
- service area notes

## 15. File Upload APIs

## 15.1 Create Upload Presign
`POST /uploads/presign`

### Body
```json
{
  "fileName": "shirt-front.jpg",
  "mimeType": "image/jpeg",
  "entityType": "order_request"
}
```

### Response
```json
{
  "success": true,
  "data": {
    "uploadUrl": "signed-url",
    "publicUrl": "final-url",
    "storageKey": "key"
  }
}
```

## 15.2 Register Uploaded File
`POST /uploads/confirm`

### Body
```json
{
  "entityType": "order_request",
  "entityId": "uuid",
  "publicUrl": "https://...",
  "storageKey": "..."
}
```

## 16. Admin User APIs

## 16.1 List Users
`GET /admin/users`

## 16.2 View User
`GET /admin/users/:id`

## 16.3 Block User
`POST /admin/users/:id/block`

## 16.4 Unblock User
`POST /admin/users/:id/unblock`

## 17. Access Control Rules

### Customer
Can:
- browse catalog
- manage profile
- save measurements
- place orders
- submit alteration/repair requests
- view own orders
- rate delivered orders
- request refund via WhatsApp redirect

### Super Admin
Can:
- manage all content
- manage all pricing
- manage delivery estimates
- manage all orders
- manage users and roles
- manage settings
- manage CMS

### Finance
Can:
- edit pricing fields allowed by policy
- view payments and refunds
- approve or review refund workflows if enabled

### Content Editor
Can:
- manage products, variants, images
- manage CMS pages, banners, FAQs, testimonials
- manage measurement templates only if granted

## 18. Validation Rules

1. Never accept measurement submissions without validating against template fields.
2. Never create a ready-made order without a valid product and variant snapshot.
3. Never allow a quote-based request to skip photo upload.
4. Never expose admin-only settings through public endpoints.
5. Never trust client-side totals for Stripe payment amounts.
6. Never let order status jump to delivered without admin action.
7. Never allow a customer to modify another customer’s data.
8. Never overwrite historical status logs.
9. Never create payment records without a corresponding order.
10. Never let quote-based alteration work proceed as a fixed-price checkout.

## 19. Recommended Endpoint Grouping for Implementation

Suggested code modules:
- `auth`
- `users`
- `catalog`
- `measurements`
- `orders`
- `payments`
- `uploads`
- `cms`
- `admin`
- `settings`
- `webhooks`

## 20. Minimal MVP Endpoint Set

If development must be aggressively reduced, the first production slice should include:
- OTP auth
- catalog listing and detail
- measurement templates and saved profiles
- ready-made order creation
- alteration/repair request submission
- order status updates
- Stripe payment intent and webhook
- admin product and template management
- admin order status updates
- CMS home page and banners
- WhatsApp refund/request redirect

## 22. Security Addendum

This addendum supersedes any conflicting or vague implementation assumptions above.

### 22.1 Stripe Payment Intent Creation
`POST /payments/stripe/create-intent`

Rules:
- Amount must be computed on the server from the persisted order snapshot.
- Use a Stripe idempotency key derived from `orderId` plus the payment attempt version.
- Repeated create-intent requests for the same live attempt must not create duplicate Stripe objects.

### 22.2 Stripe Webhook Processing
`POST /payments/stripe/webhook`

Required behavior:
- Read the raw request body and verify the Stripe signature header.
- Extract `event.id` and `event.type`.
- Insert the event into a dedicated `stripe_webhook_events` table before applying side effects.
- If the event already exists, return `200 OK` and do nothing else.
- Process payment/order updates in one transaction.
- Write the audit log only after the payment and order state are consistent.
- Mark the event as processed only after all writes succeed.
- Record failures in the webhook event table for later inspection.

Idempotency rule:
- The same Stripe event must never produce two payment rows, two order updates, or two audit trails.

### 22.3 JSONB Validation Contract
Any endpoint that writes to `jsonb` columns must validate the payload server-side before persistence.

Affected write paths include, at minimum:
- measurement template field options
- measurement presets
- saved measurement profiles
- order snapshots
- alteration/repair request snapshots
- CMS page content
- CMS blocks
- site settings
- payment raw responses
- admin activity metadata

Validation rules:
- Never trust client-side JSON structure.
- Reject malformed payloads before ORM/database writes.
- Use strict schemas shared between API handlers and validators.
- Treat JSONB as controlled storage, not a free-form dump.

### 22.4 Endpoint Behavior Override
If any earlier section is read as allowing duplicate payment processing or unvalidated JSONB writes, this addendum overrides it.
