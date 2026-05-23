# System Workflows & Lifecycles

This document explains the core business logic loops within StitchIT.

## 1. Ready-Made E-Commerce Checkout Flow
The standard purchasing path for products in the catalog.

1. **Add to Cart**: User adds a product variant to the Global Cart via `ProductInteractiveSection.tsx`.
2. **Checkout Review**: User reviews cart items and selects a saved Address in `CheckoutClient.tsx`.
3. **Order Placement**: 
   - A `POST` request is sent to `/api/v1/orders/ready-made`.
   - The backend validates prices, creates the `Order` and `OrderItem` rows, and saves snapshots of the prices/address.
4. **Payment Selection**:
   - If **COD**: Order is finalized as `placed`. User is redirected to `/checkout/success`.
   - If **Razorpay**: The backend creates a Razorpay Order ID. The frontend launches the Razorpay Checkout Modal. Upon success, `/api/v1/payments/razorpay/verify` is called to validate the signature and mark the order `paid`.
5. **Fulfillment Tracking**: Admins process the order, and users track the status (`placed` -> `processing` -> `shipped` -> `delivered`) on the Order Details page.

## 2. Alterations & Repair Lifecycle (Service Requests)
StitchIT isn't just about selling clothes; it's about altering and repairing them. This creates a unique async workflow.

1. **Submission**: User navigates to `/alterations` and submits a form detailing the garment and the requested fix.
2. **Request Created**: Backend (`/api/v1/orders/service-request`) creates an `Order` with `orderType: "alteration"`, and links an `OrderServiceRequest` record. The status is `quote_pending`.
3. **Admin Review**: An Admin reviews the request in the portal, determines a price, and submits a quote. The order status shifts to `quote_shared`.
4. **Client Approval**:
   - The user sees a "View & Pay Quote" badge on their order list.
   - They open the order, review the quoted price, and click "Pay Online".
   - Razorpay payment is triggered. Upon successful verification via `/api/v1/payments/razorpay/verify`, the order status becomes `quote_approved` and `clientAccepted` is set to `true`.
5. **Execution**: The item is picked up, altered, and returned to the user.

## 3. The Measurement System Architecture
Custom clothing requires precise measurements.

1. **Templates**: Admins define `MeasurementTemplates` (e.g., "Men's Suit"). They specify exactly what fields are required (Chest, Waist, Shoulder, etc.).
2. **Profiles**: Users fill out these templates and save them as `UserMeasurementProfiles` via their account dashboard.
3. **Linkage**: When adding a customizable product to the cart, the user must select one of their saved profiles that matches the product's required `templateId`. The measurement values are then snapped and saved into the `OrderItemMeasurementValue` table during checkout so that historical orders remain accurate even if the user updates their profile later.
