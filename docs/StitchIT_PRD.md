# StitchIT PRD

## 1. Overview

**Product name:** StitchIT

**Product type:** Full-stack tailoring and alteration web application

**Launch market:** North India, primarily Delhi NCR

**Language:** English

**Platform:** Web app only for MVP

StitchIT is a tailoring commerce platform where customers can browse ready-made designs, choose a design variant, select a measurement template, enter measurements, and place an order. The platform also supports alteration and repair requests such as fixing shirts, pants, buttons, hemming, and other tailoring work. For alteration and repair requests, the customer uploads images and submits a query, after which the client/business owner handles the rest of the communication and confirmation through WhatsApp.

The system must support customer authentication, saved measurement profiles, order management, payment, admin content management, pricing control, delivery time control, and order status visibility. The platform should be production-ready in structure, but optimized for an MVP that can be built efficiently with AI-assisted development.

## 2. Product Vision

Make tailoring and clothing alterations feel as simple as online shopping.

Customers should be able to:
- discover ready-made designs,
- choose a color or variant,
- select a measurement template,
- save measurements for future orders,
- submit alteration and repair requests by uploading photos,
- receive simple order progress updates,
- pay online or cash on delivery,
- leave ratings after delivery,
- contact the business through WhatsApp for quote-based queries and refunds.

The business owner should be able to:
- manage products and design variants,
- upload and edit catalog content,
- control prices and delivery estimates,
- manage measurement templates,
- update order stages,
- oversee customer requests,
- operate from a single admin system with role-based access.

## 3. Goals

### Business goals
- Validate online tailoring and repair ordering in a local market.
- Reduce manual coordination overhead for the business owner.
- Create a scalable digital base for future catalog expansion.
- Enable quote-based alteration/fixing workflows through WhatsApp handoff.
- Keep operations simple enough for a small team or single owner to manage.

### Product goals
- Make browsing and ordering easy for women’s tailoring products first.
- Support men’s products through the same system structure, even if initial catalog is placeholder-based.
- Allow saved measurements so repeat orders are faster.
- Provide clear status visibility without complex live tracking.
- Ensure admin can update catalog content without developer involvement.

### Technical goals
- Use a clean, modular, production-oriented architecture.
- Keep implementation AI-friendly with clear separation of concerns.
- Minimize unnecessary complexity.
- Avoid overbuilding tracking, logistics automation, or marketplace logic for MVP.

## 4. Non-goals for MVP

The following are explicitly out of scope unless later added:
- Live logistics tracking map
- Multi-vendor marketplace
- Automated courier integration
- AI body-scanning or camera-based measurement extraction
- In-app customer support chat
- Separate mobile app
- Blog system
- Loyalty program
- Subscription plans
- Advanced recommendation engine
- Complex refund automation beyond WhatsApp routing
- Inventory and warehouse management
- Men’s category finalization beyond placeholder support

## 5. Target Users

### Primary customer segment
- Women in Delhi NCR
- Users who buy stitched clothing or tailoring services
- Users who need alteration, repair, or fixing work

### Secondary customer segment
- Men who may later use the same system
- Family members who may store a single measurement profile

### Internal users
- Super admin
- Finance user
- Content editor

## 6. Core User Journeys

### Journey A: Ready-made stitched clothing order
1. User opens the website.
2. User logs in with phone OTP.
3. User browses product catalog and design variants.
4. User selects a design.
5. User selects a color or other allowed variant.
6. User chooses a standard size preset or custom measurement template.
7. User enters measurements.
8. User confirms delivery address.
9. User pays by Stripe or chooses COD where applicable.
10. Order is created.
11. Customer sees simple status updates:
   - pickup date
   - under stitching
   - out for delivery
   - delivered
12. After delivery, customer can rate the order.

### Journey B: Alteration or fixing request
1. User logs in.
2. User opens alteration/fixing page.
3. User uploads one or more images.
4. User writes a short query and selects purpose.
5. User submits the request.
6. The system shows a “Request Submitted” state.
7. The user is directed to follow up on WhatsApp.
8. The business owner handles quote, acceptance, and further steps manually through WhatsApp.
9. Any payment can be handled after quote confirmation, depending on business decision.

### Journey C: Saved measurement re-order
1. User logs in.
2. User opens an existing saved profile.
3. User selects a previous measurement set.
4. User places a new order faster without re-entering all values.

## 7. Functional Requirements

## 7.1 Authentication
- Phone OTP login is mandatory.
- Users must be logged in to place any order.
- Single account per phone number.
- Session management should be secure and persistent enough for normal consumer usage.

## 7.2 Customer account
Customer profile should include:
- personal details
- phone number
- saved measurement profile
- saved address book
- order history
- ratings/reviews history
- refund contact action via WhatsApp
- editable measurement entries

## 7.3 Product catalog
The catalog must support:
- product listing
- category listing
- ready-made design cards
- placeholder images at launch
- future admin upload of real category assets
- variant selection for color
- configurable product fields from admin
- product detail pages

Initial categories may be placeholder-based and can be expanded later. The system should support women’s tailoring categories first, with men’s support structurally available even if not finalized.

## 7.4 Product configurator
For ready-made orders:
- user picks design first
- user selects allowed color or variant options
- user selects size preset or custom measurement route
- user proceeds to measurement form
- user submits order

The system should be able to support additional configurable attributes later such as fabric, fit, neckline, sleeve style, and others from the admin panel.

## 7.5 Measurement templates
Measurement templates must:
- be configurable by garment type
- support standard size presets and custom measurements
- be editable from admin
- allow measurements to be saved for future use
- support one saved profile per user for MVP

Recommended MVP behavior:
- standard size presets map to a template with default ranges
- custom mode allows manual input of exact values
- measurements are editable by the user later

## 7.6 Alteration and fixing requests
The alteration/fixing flow must include:
- image upload
- short description/query
- issue purpose field
- submission confirmation
- WhatsApp follow-up trigger

The client/business owner controls:
- whether the request is accepted
- pricing/quote
- further coordination
- final decision on the work

## 7.7 Pricing
Pricing must be manageable from admin.

Pricing types:
- fixed price for standard ready-made products
- editable quote-based pricing for alteration/fixing items
- delivery time estimate control by item or category

Admin should be able to update:
- product price
- quote price ranges
- delivery time
- budget range of items

## 7.8 Payment
Supported payment modes:
- Stripe prepaid payment
- Cash on delivery

Payment behavior:
- ready-made orders can be paid online or by COD where enabled
- quote-based alteration/fixing can route to WhatsApp after submission
- final payment rules for alteration/fixing can remain business-managed

## 7.9 Order status system
The customer should see only four simple stages:
- pickup date
- under stitching
- out for delivery
- delivered

These statuses should be managed from admin.

Internal system may maintain more detailed status fields, but customer-facing output should remain simple.

## 7.10 Reviews and ratings
After delivery:
- user can rate the order
- review should be stored in the database
- review can be used for internal quality signals

## 7.11 Refund handling
Refund requests should not be fully automated in MVP.
Instead:
- customer clicks refund option after delivery or from order detail
- system routes to client WhatsApp with order context
- client handles refund manually

## 7.12 WhatsApp integration
WhatsApp should be used for:
- alteration/fixing follow-up
- refund requests
- quote discussions
- manual support escalation if needed

If possible, use click-to-chat links with prefilled details.

## 7.13 CMS
The content editor should be able to manage:
- homepage banners
- featured designs
- design cards
- content blocks
- about page content
- FAQ content
- contact text
- footer content
- static policies
- placeholder category content

## 7.14 Admin system
Single application with role-based access.

Roles:
- super admin
- finance
- content editor

Super admin:
- full access
- manage users, products, content, orders, pricing, delivery time, templates, and roles

Finance:
- edit price and quote-related fields
- manage monetary controls
- may also handle refund review if required later

Content editor:
- upload and manage catalog content
- manage banners, categories, variants, and public-facing copy

## 8. Suggested MVP Scope

### Include in MVP
- phone OTP login
- customer profile
- saved measurement profile
- product catalog
- design variants
- color variants
- size presets and custom measurements
- alteration/fixing request form
- WhatsApp handoff
- Stripe and COD support
- admin panel
- pricing management
- delivery time management
- order status management
- ratings
- refund WhatsApp routing
- CMS for key public pages

### Defer after MVP
- multi-profile family accounts
- multi-language support
- live logistics tracking
- advanced analytics dashboard
- blog
- notifications beyond WhatsApp and basic transactional messages
- AI measurement assistance
- category-specific recommendation engine

## 9. Success Metrics

Since no hard target is fixed yet, use the following operational metrics:
- number of completed orders
- conversion rate from catalog to checkout
- percentage of returning users using saved measurements
- number of alteration/fixing requests submitted
- percentage of orders successfully completed without support intervention
- number of WhatsApp handoff resolutions
- average time to complete order setup

## 10. User Experience Principles

- Keep the interface simple and direct.
- Avoid cluttered e-commerce complexity.
- Make measurement entry clear and understandable.
- Use obvious CTAs.
- Keep status tracking minimal and non-confusing.
- Make admin control powerful but not overcomplicated.
- Prefer fewer steps over fancy interactions.

## 11. Key Risks

- Unfinalized category list may delay content population.
- Quote-based workflow may create operational ambiguity if admin rules are not strict.
- Payment and refund handling via WhatsApp may require careful manual discipline.
- Saved measurements need validation to prevent wrong inputs.
- Customers may confuse ready-made products with tailor-made items unless the UI clearly distinguishes them.

## 12. Open Product Decisions

These should be resolved during implementation or content loading:
- exact women’s category list
- exact men’s category list
- final public wording for order statuses
- final field set in the product configurator
- final policy for alteration/fixing payment timing
- exact service area limits
- exact delivery logic
- whether standard size presets include brand-like measurements or generic sizes only

## 13. Final Product Summary

StitchIT is a customer-facing tailoring and alteration platform with a strong operational backend. The MVP should focus on a clean ready-made clothing flow, saved measurements, alteration and repair requests, WhatsApp-based quote handling, and strong admin controls. The goal is not to build a giant marketplace. The goal is to build a practical, production-grade system that a real tailoring business can operate without chaos, which is already asking a lot from the species.
