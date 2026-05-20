# StitchIT DB Schema

## 1. Purpose

This document defines the production-ready PostgreSQL schema for StitchIT. It is designed for:
- a single web app with customer and admin access
- phone OTP authentication
- ready-made tailoring orders
- alteration and repair requests
- saved measurement profiles
- pricing and delivery-time control from admin
- WhatsApp-based follow-up for quote-driven requests
- Stripe payment support and COD support
- CMS-managed content

## 2. Schema Design Principles

1. Use PostgreSQL as the source of truth.
2. Use UUID primary keys for all major tables.
3. Store all timestamps in UTC.
4. Keep customer and admin users in the same `users` table.
5. Use soft deletes for content-heavy records where recovery is useful.
6. Snapshot dynamic values into orders so later catalog edits do not alter historical orders.
7. Keep quote-based alteration and repair requests separate from fixed-price ready-made orders.
8. Store status changes in history tables, not only the current order record.
9. Keep media metadata in one place and reference it everywhere else.

## 3. Enums

### 3.1 User and access enums
- `user_status`: `active`, `blocked`, `invited`, `deleted`
- `role_slug`: `customer`, `super_admin`, `finance`, `content_editor`
- `auth_otp_purpose`: `login`, `signup`, `reset_login`
- `session_status`: `active`, `revoked`, `expired`

### 3.2 Catalog enums
- `product_status`: `draft`, `active`, `inactive`, `archived`
- `variant_status`: `active`, `inactive`
- `media_entity_type`: `product`, `variant`, `banner`, `cms_block`, `page`, `testimonial`, `faq`, `site_setting`, `order_request`
- `pricing_type`: `fixed`, `range`, `quote_required`
- `delivery_rule_type`: `fixed_days`, `range_days`, `custom_days`

### 3.3 Measurement enums
- `measurement_field_type`: `number`, `select`, `text`, `boolean`
- `measurement_unit`: `inch`, `cm`
- `measurement_profile_status`: `active`, `archived`

### 3.4 Order enums
- `order_type`: `ready_made`, `alteration`, `repair`
- `order_status`: `placed`, `pickup_scheduled`, `under_stitching`, `out_for_delivery`, `delivered`, `cancelled`, `refund_requested`, `quote_pending`, `quote_shared`, `quote_approved`, `quote_rejected`
- `payment_method`: `stripe`, `cod`
- `payment_status`: `pending`, `authorized`, `paid`, `failed`, `refunded`, `partially_refunded`
- `refund_status`: `pending`, `approved`, `processed`, `failed`, `rejected`
- `fulfillment_channel`: `store_handled`, `whatsapp_handled`

### 3.5 CMS enums
- `cms_page_status`: `draft`, `published`, `archived`
- `banner_status`: `active`, `inactive`
- `faq_status`: `active`, `inactive`
- `testimonial_status`: `active`, `inactive`

## 4. Core Tables

## 4.1 `roles`
Stores the role catalog.

| Column | Type | Constraints | Notes |
|---|---|---|---|
| id | uuid | PK | |
| slug | text | unique, not null | `customer`, `super_admin`, `finance`, `content_editor` |
| name | text | not null | Human-readable role name |
| description | text | nullable | |
| created_at | timestamptz | not null | |
| updated_at | timestamptz | not null | |

## 4.2 `users`
Single user table for customers and admins.

| Column | Type | Constraints | Notes |
|---|---|---|---|
| id | uuid | PK | |
| role_id | uuid | FK -> roles.id, not null | One primary role per user |
| full_name | text | not null | |
| phone | text | unique, not null | E.164 or normalized Indian phone format |
| email | text | unique, nullable | Optional |
| status | user_status | not null, default `active` | |
| avatar_url | text | nullable | |
| last_login_at | timestamptz | nullable | |
| created_at | timestamptz | not null | |
| updated_at | timestamptz | not null | |
| deleted_at | timestamptz | nullable | Soft delete |

### Indexes
- unique index on `phone`
- unique index on `email` where email is not null
- index on `role_id`
- index on `status`

## 4.3 `auth_otps`
Stores phone OTP login challenges.

| Column | Type | Constraints | Notes |
|---|---|---|---|
| id | uuid | PK | |
| phone | text | not null | |
| otp_hash | text | not null | Never store OTP in plain text |
| purpose | auth_otp_purpose | not null | |
| expires_at | timestamptz | not null | |
| verified_at | timestamptz | nullable | |
| attempts | integer | not null, default 0 | |
| max_attempts | integer | not null, default 5 | |
| consumed_at | timestamptz | nullable | |
| created_at | timestamptz | not null | |

### Indexes
- index on `phone`
- index on `expires_at`
- index on `created_at`

## 4.4 `sessions`
Stores authenticated sessions.

| Column | Type | Constraints | Notes |
|---|---|---|---|
| id | uuid | PK | |
| user_id | uuid | FK -> users.id, not null | |
| session_token_hash | text | unique, not null | Hash only |
| status | session_status | not null, default `active` | |
| ip_address | inet | nullable | |
| user_agent | text | nullable | |
| expires_at | timestamptz | not null | |
| revoked_at | timestamptz | nullable | |
| created_at | timestamptz | not null | |
| updated_at | timestamptz | not null | |

### Indexes
- index on `user_id`
- index on `status`
- index on `expires_at`

## 4.5 `addresses`
Saved customer addresses.

| Column | Type | Constraints | Notes |
|---|---|---|---|
| id | uuid | PK | |
| user_id | uuid | FK -> users.id, not null | |
| label | text | not null | Example: Home, Office |
| recipient_name | text | not null | |
| phone | text | not null | |
| line1 | text | not null | |
| line2 | text | nullable | |
| landmark | text | nullable | |
| city | text | not null | |
| state | text | not null | |
| pincode | text | not null | |
| is_default | boolean | not null, default false | |
| created_at | timestamptz | not null | |
| updated_at | timestamptz | not null | |
| deleted_at | timestamptz | nullable | Soft delete |

### Indexes
- index on `user_id`
- index on `is_default`

## 4.6 `categories`
Product categories for the ready-made catalog.

| Column | Type | Constraints | Notes |
|---|---|---|---|
| id | uuid | PK | |
| parent_id | uuid | FK -> categories.id, nullable | For category hierarchy |
| name | text | not null | |
| slug | text | unique, not null | |
| description | text | nullable | |
| sort_order | integer | not null, default 0 | |
| is_active | boolean | not null, default true | |
| created_at | timestamptz | not null | |
| updated_at | timestamptz | not null | |
| deleted_at | timestamptz | nullable | |

### Indexes
- index on `parent_id`
- index on `is_active`
- unique index on `slug`

## 4.7 `measurement_templates`
Defines the measurement structure for a garment or design family.

| Column | Type | Constraints | Notes |
|---|---|---|---|
| id | uuid | PK | |
| category_id | uuid | FK -> categories.id, nullable | Optional link |
| name | text | not null | Example: Suit, Kurti, Shirt |
| slug | text | unique, not null | |
| description | text | nullable | |
| unit | measurement_unit | not null, default `inch` | |
| is_active | boolean | not null, default true | |
| created_at | timestamptz | not null | |
| updated_at | timestamptz | not null | |
| deleted_at | timestamptz | nullable | |

### Indexes
- index on `category_id`
- unique index on `slug`

## 4.8 `measurement_template_fields`
Individual fields inside a measurement template.

| Column | Type | Constraints | Notes |
|---|---|---|---|
| id | uuid | PK | |
| template_id | uuid | FK -> measurement_templates.id, not null | |
| field_key | text | not null | Stable key like `bust`, `waist`, `length` |
| field_label | text | not null | Human-readable label |
| field_type | measurement_field_type | not null | |
| unit | measurement_unit | nullable | For numeric fields |
| is_required | boolean | not null, default true | |
| min_value | numeric(10,2) | nullable | |
| max_value | numeric(10,2) | nullable | |
| options_json | jsonb | nullable | For select fields |
| help_text | text | nullable | |
| sort_order | integer | not null, default 0 | |
| is_active | boolean | not null, default true | |
| created_at | timestamptz | not null | |
| updated_at | timestamptz | not null | |

### Indexes
- index on `template_id`
- unique index on (`template_id`, `field_key`)

## 4.9 `measurement_presets`
Stores standard size presets mapped to a template.

| Column | Type | Constraints | Notes |
|---|---|---|---|
| id | uuid | PK | |
| template_id | uuid | FK -> measurement_templates.id, not null | |
| preset_name | text | not null | Example: XS, S, M, L, XL |
| preset_code | text | not null | Stable code |
| values_json | jsonb | not null | Maps field_key to value |
| is_active | boolean | not null, default true | |
| created_at | timestamptz | not null | |
| updated_at | timestamptz | not null | |

### Indexes
- unique index on (`template_id`, `preset_code`)
- index on `template_id`

## 4.10 `user_measurement_profiles`
Saved user-specific measurement profiles.

| Column | Type | Constraints | Notes |
|---|---|---|---|
| id | uuid | PK | |
| user_id | uuid | FK -> users.id, not null | |
| template_id | uuid | FK -> measurement_templates.id, not null | |
| profile_name | text | not null | Example: My Suit Measurements |
| is_default | boolean | not null, default false | |
| status | measurement_profile_status | not null, default `active` | |
| notes | text | nullable | |
| created_at | timestamptz | not null | |
| updated_at | timestamptz | not null | |
| archived_at | timestamptz | nullable | |

### Indexes
- index on `user_id`
- index on `template_id`
- index on `is_default`

## 4.11 `user_measurement_profile_values`
Individual stored values for a user measurement profile.

| Column | Type | Constraints | Notes |
|---|---|---|---|
| id | uuid | PK | |
| profile_id | uuid | FK -> user_measurement_profiles.id, not null | |
| field_key | text | not null | Must match template field key |
| field_label | text | not null | Snapshot label for resilience |
| value_text | text | nullable | |
| value_number | numeric(10,2) | nullable | |
| unit | measurement_unit | nullable | |
| created_at | timestamptz | not null | |
| updated_at | timestamptz | not null | |

### Indexes
- unique index on (`profile_id`, `field_key`)
- index on `profile_id`

## 4.12 `products`
Catalog items shown to customers.

| Column | Type | Constraints | Notes |
|---|---|---|---|
| id | uuid | PK | |
| category_id | uuid | FK -> categories.id, nullable | |
| template_id | uuid | FK -> measurement_templates.id, nullable | Optional if product uses a template |
| name | text | not null | |
| slug | text | unique, not null | |
| short_description | text | nullable | |
| description | text | nullable | |
| status | product_status | not null, default `draft` | |
| pricing_type | pricing_type | not null, default `fixed` | |
| base_price | numeric(12,2) | nullable | Used for fixed pricing |
| min_price | numeric(12,2) | nullable | Used for range/quote |
| max_price | numeric(12,2) | nullable | Used for range/quote |
| delivery_rule_type | delivery_rule_type | not null, default `fixed_days` | |
| delivery_days_min | integer | nullable | |
| delivery_days_max | integer | nullable | |
| budget_min | numeric(12,2) | nullable | Optional admin-configured range |
| budget_max | numeric(12,2) | nullable | Optional admin-configured range |
| is_featured | boolean | not null, default false | |
| sort_order | integer | not null, default 0 | |
| created_by | uuid | FK -> users.id, nullable | Admin audit |
| updated_by | uuid | FK -> users.id, nullable | Admin audit |
| published_at | timestamptz | nullable | |
| created_at | timestamptz | not null | |
| updated_at | timestamptz | not null | |
| deleted_at | timestamptz | nullable | |

### Indexes
- index on `category_id`
- index on `template_id`
- index on `status`
- index on `is_featured`
- unique index on `slug`

## 4.13 `product_variants`
Variant rows for color and optional future configuration.

| Column | Type | Constraints | Notes |
|---|---|---|---|
| id | uuid | PK | |
| product_id | uuid | FK -> products.id, not null | |
| name | text | not null | Example: Red, Navy Blue |
| sku | text | unique, nullable | |
| color_name | text | nullable | |
| color_hex | text | nullable | |
| extra_price | numeric(12,2) | not null, default 0 | |
| image_url | text | nullable | |
| status | variant_status | not null, default `active` | |
| sort_order | integer | not null, default 0 | |
| created_at | timestamptz | not null | |
| updated_at | timestamptz | not null | |

### Indexes
- index on `product_id`
- index on `status`
- unique index on `sku` where sku is not null

## 4.14 `product_images`
Additional catalog imagery.

| Column | Type | Constraints | Notes |
|---|---|---|---|
| id | uuid | PK | |
| product_id | uuid | FK -> products.id, nullable | |
| variant_id | uuid | FK -> product_variants.id, nullable | |
| url | text | not null | |
| alt_text | text | nullable | |
| sort_order | integer | not null, default 0 | |
| created_at | timestamptz | not null | |

### Indexes
- index on `product_id`
- index on `variant_id`

## 4.15 `media_assets`
Central media library for all uploads and CMS assets.

| Column | Type | Constraints | Notes |
|---|---|---|---|
| id | uuid | PK | |
| entity_type | media_entity_type | not null | |
| entity_id | uuid | not null | |
| file_name | text | not null | |
| mime_type | text | not null | |
| file_size_bytes | bigint | not null | |
| storage_provider | text | not null | Example: s3 |
| storage_key | text | not null | |
| public_url | text | not null | |
| width | integer | nullable | |
| height | integer | nullable | |
| sort_order | integer | not null, default 0 | |
| uploaded_by | uuid | FK -> users.id, nullable | |
| created_at | timestamptz | not null | |

### Indexes
- index on (`entity_type`, `entity_id`)
- index on `uploaded_by`

## 4.16 `orders`
Core order record.

| Column | Type | Constraints | Notes |
|---|---|---|---|
| id | uuid | PK | |
| order_number | text | unique, not null | Human-friendly order id |
| user_id | uuid | FK -> users.id, not null | |
| order_type | order_type | not null | |
| status | order_status | not null | Current public state |
| payment_method | payment_method | not null | |
| payment_status | payment_status | not null, default `pending` | |
| fulfillment_channel | fulfillment_channel | not null, default `store_handled` | |
| address_id | uuid | FK -> addresses.id, nullable | Nullable for WhatsApp-only flows if needed |
| customer_name_snapshot | text | not null | Snapshot |
| customer_phone_snapshot | text | not null | Snapshot |
| customer_address_snapshot | jsonb | nullable | Full shipping/pickup snapshot |
| subtotal_amount | numeric(12,2) | not null, default 0 | |
| discount_amount | numeric(12,2) | not null, default 0 | |
| shipping_amount | numeric(12,2) | not null, default 0 | |
| tax_amount | numeric(12,2) | not null, default 0 | |
| total_amount | numeric(12,2) | not null, default 0 | |
| currency | text | not null, default `INR` | |
| pickup_scheduled_at | timestamptz | nullable | Public stage 1 |
| stitching_started_at | timestamptz | nullable | Internal timestamp |
| out_for_delivery_at | timestamptz | nullable | Public stage 3 |
| delivered_at | timestamptz | nullable | Public stage 4 |
| cancelled_at | timestamptz | nullable | |
| cancellation_reason | text | nullable | |
| rating_value | integer | nullable | 1 to 5 |
| rating_comment | text | nullable | |
| refund_requested_at | timestamptz | nullable | |
| refund_whatsapp_sent_at | timestamptz | nullable | |
| notes | text | nullable | Internal notes |
| created_at | timestamptz | not null | |
| updated_at | timestamptz | not null | |

### Indexes
- unique index on `order_number`
- index on `user_id`
- index on `order_type`
- index on `status`
- index on `payment_status`
- index on `pickup_scheduled_at`

## 4.17 `order_items`
Line items for ready-made orders.

| Column | Type | Constraints | Notes |
|---|---|---|---|
| id | uuid | PK | |
| order_id | uuid | FK -> orders.id, not null | |
| product_id | uuid | FK -> products.id, not null | |
| variant_id | uuid | FK -> product_variants.id, nullable | |
| template_id | uuid | FK -> measurement_templates.id, nullable | |
| quantity | integer | not null, default 1 | |
| unit_price | numeric(12,2) | not null | Snapshot |
| line_total | numeric(12,2) | not null | Snapshot |
| selected_color_snapshot | text | nullable | |
| selected_variant_snapshot | jsonb | nullable | |
| created_at | timestamptz | not null | |

### Indexes
- index on `order_id`
- index on `product_id`
- index on `variant_id`

## 4.18 `order_item_measurement_values`
Snapshot of the measurements used for a specific order item.

| Column | Type | Constraints | Notes |
|---|---|---|---|
| id | uuid | PK | |
| order_item_id | uuid | FK -> order_items.id, not null | |
| field_key | text | not null | |
| field_label | text | not null | Snapshot |
| value_text | text | nullable | |
| value_number | numeric(10,2) | nullable | |
| unit | measurement_unit | nullable | |
| source_profile_id | uuid | FK -> user_measurement_profiles.id, nullable | |
| created_at | timestamptz | not null | |

### Indexes
- unique index on (`order_item_id`, `field_key`)
- index on `order_item_id`

## 4.19 `order_service_requests`
Quote-based alteration and repair jobs.

| Column | Type | Constraints | Notes |
|---|---|---|---|
| id | uuid | PK | |
| order_id | uuid | FK -> orders.id, unique, not null | One service request per quote-based order |
| service_type | order_type | not null | Must be `alteration` or `repair` |
| item_type | text | not null | Example: shirt, pant, kurti |
| issue_type | text | not null | Example: fitting, button repair, hemming |
| description | text | not null | User query |
| client_accepted | boolean | not null, default false | Set after WhatsApp confirmation |
| client_quote_amount | numeric(12,2) | nullable | Filled by admin/client |
| client_quote_notes | text | nullable | |
| quote_shared_at | timestamptz | nullable | |
| quote_approved_at | timestamptz | nullable | |
| whatsapp_thread_url | text | nullable | Optional stored link |
| created_at | timestamptz | not null | |
| updated_at | timestamptz | not null | |

### Indexes
- unique index on `order_id`
- index on `service_type`
- index on `client_accepted`

## 4.20 `order_service_request_photos`
Uploaded photos for alteration and repair jobs.

| Column | Type | Constraints | Notes |
|---|---|---|---|
| id | uuid | PK | |
| service_request_id | uuid | FK -> order_service_requests.id, not null | |
| media_asset_id | uuid | FK -> media_assets.id, not null | |
| created_at | timestamptz | not null | |

### Indexes
- index on `service_request_id`

## 4.21 `order_status_history`
Immutable status log for every order.

| Column | Type | Constraints | Notes |
|---|---|---|---|
| id | uuid | PK | |
| order_id | uuid | FK -> orders.id, not null | |
| previous_status | order_status | nullable | |
| new_status | order_status | not null | |
| changed_by | uuid | FK -> users.id, nullable | Admin or system |
| change_reason | text | nullable | |
| metadata_json | jsonb | nullable | Extra details |
| created_at | timestamptz | not null | |

### Indexes
- index on `order_id`
- index on `new_status`
- index on `created_at`

## 4.22 `payments`
Payment records for Stripe and COD.

| Column | Type | Constraints | Notes |
|---|---|---|---|
| id | uuid | PK | |
| order_id | uuid | FK -> orders.id, not null | |
| method | payment_method | not null | |
| provider | text | not null | Example: stripe, cod |
| provider_reference | text | nullable | Stripe payment intent id or COD reference |
| amount | numeric(12,2) | not null | |
| currency | text | not null, default `INR` | |
| status | payment_status | not null | |
| paid_at | timestamptz | nullable | |
| raw_response_json | jsonb | nullable | |
| created_at | timestamptz | not null | |
| updated_at | timestamptz | not null | |

### Indexes
- index on `order_id`
- index on `status`
- index on `provider_reference`

## 4.23 `refunds`
Refund records.

| Column | Type | Constraints | Notes |
|---|---|---|---|
| id | uuid | PK | |
| order_id | uuid | FK -> orders.id, not null | |
| payment_id | uuid | FK -> payments.id, nullable | |
| amount | numeric(12,2) | not null | |
| status | refund_status | not null | Tracks refund lifecycle independently from payments |
| reason | text | nullable | |
| processed_by | uuid | FK -> users.id, nullable | |
| whatsapp_sent_at | timestamptz | nullable | |
| created_at | timestamptz | not null | |
| updated_at | timestamptz | not null | |

### Indexes
- index on `order_id`
- index on `status`

## 4.24 `site_settings`
Key-value table for global business settings.

| Column | Type | Constraints | Notes |
|---|---|---|---|
| id | uuid | PK | |
| setting_key | text | unique, not null | Example: whatsapp_number, support_email |
| setting_value | jsonb | not null | Flexible configuration |
| value_type | text | not null | Example: string, number, json, boolean |
| is_public | boolean | not null, default false | Public-safe values only |
| updated_by | uuid | FK -> users.id, nullable | |
| created_at | timestamptz | not null | |
| updated_at | timestamptz | not null | |

### Indexes
- unique index on `setting_key`

## 4.25 `banners`
Homepage and campaign banners.

| Column | Type | Constraints | Notes |
|---|---|---|---|
| id | uuid | PK | |
| title | text | not null | |
| subtitle | text | nullable | |
| cta_text | text | nullable | |
| cta_url | text | nullable | |
| desktop_media_asset_id | uuid | FK -> media_assets.id, nullable | |
| mobile_media_asset_id | uuid | FK -> media_assets.id, nullable | |
| status | banner_status | not null, default `active` | |
| sort_order | integer | not null, default 0 | |
| start_at | timestamptz | nullable | |
| end_at | timestamptz | nullable | |
| created_by | uuid | FK -> users.id, nullable | |
| updated_by | uuid | FK -> users.id, nullable | |
| created_at | timestamptz | not null | |
| updated_at | timestamptz | not null | |

### Indexes
- index on `status`
- index on `sort_order`

## 4.26 `cms_pages`
Static/managed content pages.

| Column | Type | Constraints | Notes |
|---|---|---|---|
| id | uuid | PK | |
| slug | text | unique, not null | Example: about, faq, contact, privacy-policy |
| title | text | not null | |
| status | cms_page_status | not null, default `draft` | |
| seo_title | text | nullable | |
| seo_description | text | nullable | |
| content_json | jsonb | not null | Page blocks/content |
| published_at | timestamptz | nullable | |
| created_by | uuid | FK -> users.id, nullable | |
| updated_by | uuid | FK -> users.id, nullable | |
| created_at | timestamptz | not null | |
| updated_at | timestamptz | not null | |

### Indexes
- unique index on `slug`
- index on `status`

## 4.27 `cms_blocks`
Reusable homepage or page sections.

| Column | Type | Constraints | Notes |
|---|---|---|---|
| id | uuid | PK | |
| page_id | uuid | FK -> cms_pages.id, nullable | Optional if block is global |
| block_key | text | not null | |
| block_type | text | not null | Example: hero, feature_grid, testimonial_strip |
| content_json | jsonb | not null | |
| sort_order | integer | not null, default 0 | |
| is_active | boolean | not null, default true | |
| created_at | timestamptz | not null | |
| updated_at | timestamptz | not null | |

### Indexes
- index on `page_id`
- unique index on (`page_id`, `block_key`)

## 4.28 `faqs`
Frequently asked questions.

| Column | Type | Constraints | Notes |
|---|---|---|---|
| id | uuid | PK | |
| question | text | not null | |
| answer | text | not null | |
| sort_order | integer | not null, default 0 | |
| status | faq_status | not null, default `active` | |
| created_by | uuid | FK -> users.id, nullable | |
| updated_by | uuid | FK -> users.id, nullable | |
| created_at | timestamptz | not null | |
| updated_at | timestamptz | not null | |

### Indexes
- index on `status`

## 4.29 `testimonials`
Customer testimonials and ratings highlights.

| Column | Type | Constraints | Notes |
|---|---|---|---|
| id | uuid | PK | |
| user_id | uuid | FK -> users.id, nullable | Optional customer link |
| customer_name | text | not null | Snapshot |
| rating | integer | not null | 1 to 5 |
| comment | text | not null | |
| status | testimonial_status | not null, default `active` | |
| sort_order | integer | not null, default 0 | |
| created_at | timestamptz | not null | |
| updated_at | timestamptz | not null | |

### Indexes
- index on `status`
- index on `rating`

## 4.30 `activity_logs`
Administrative audit trail.

| Column | Type | Constraints | Notes |
|---|---|---|---|
| id | uuid | PK | |
| actor_user_id | uuid | FK -> users.id, nullable | |
| action | text | not null | Example: product.created |
| entity_type | text | not null | |
| entity_id | uuid | nullable | |
| metadata_json | jsonb | nullable | |
| created_at | timestamptz | not null | |

### Indexes
- index on `actor_user_id`
- index on (`entity_type`, `entity_id`)
- index on `action`

## 5. Relationship Summary

- `roles` 1 -> many `users`
- `users` 1 -> many `sessions`
- `users` 1 -> many `addresses`
- `categories` 1 -> many `products`
- `measurement_templates` 1 -> many `measurement_template_fields`
- `measurement_templates` 1 -> many `measurement_presets`
- `users` 1 -> many `user_measurement_profiles`
- `user_measurement_profiles` 1 -> many `user_measurement_profile_values`
- `products` 1 -> many `product_variants`
- `products` 1 -> many `product_images`
- `orders` 1 -> many `order_items`
- `order_items` 1 -> many `order_item_measurement_values`
- `orders` 1 -> 1 `order_service_requests` for alteration/repair
- `order_service_requests` 1 -> many `order_service_request_photos`
- `orders` 1 -> many `order_status_history`
- `orders` 1 -> many `payments`
- `orders` 1 -> many `refunds`

## 6. Important Implementation Rules

1. Never modify historical order snapshots when catalog data changes.
2. Every status transition must write to `order_status_history`.
3. Every alteration or repair request must store the uploaded photos and the text query.
4. Prices shown to users must come from product snapshots, not live product tables, after order creation.
5. Admin content edits should be versioned when practical.
6. WhatsApp handoff for quote-based work should be logged in `order_service_requests`.
7. Measurement data should be validated against the active template fields at submission time.
8. Saved measurement profiles should be reusable but remain editable by the customer.
9. Site settings should only expose safe values to public APIs.
10. Product variants and categories should support future expansion without migration-heavy redesign.

## 7. Recommended Database Indexes Beyond Defaults

- `orders(user_id, created_at desc)`
- `orders(status, created_at desc)`
- `orders(order_type, created_at desc)`
- `product_variants(product_id, status)`
- `user_measurement_profiles(user_id, template_id)`
- `media_assets(entity_type, entity_id)`
- `site_settings(setting_key)`
- `cms_pages(status, slug)`
- `banners(status, sort_order)`

## 8. Notes for Prisma or ORM Mapping

- Use UUID primary keys generated at the application or database layer.
- Map enums directly in Prisma for strict validation.
- Use `jsonb` only where the shape is intentionally flexible.
- Prefer relational tables for anything queried frequently.
- Store admin and customer users in the same model, differentiated by role.
- Use `deleted_at` for soft-deleted content where it matters.

## 9. Security and Integrity Addendum

This addendum supersedes any conflicting or vague implementation assumptions above.

### 9.1 Stripe Webhook Idempotency
- Stripe webhook deliveries must be treated as at-least-once delivery.
- The backend must store Stripe `event.id` in a dedicated table with a unique constraint before applying any side effects.
- Duplicate webhook deliveries must return success and perform no additional writes.
- The webhook handler must be transactional: event log insert, payment update, order update, and audit log write must succeed or fail together.

### 9.2 Dedicated Webhook Event Table

## `stripe_webhook_events`
Immutable event log used to guarantee webhook idempotency.

| Column | Type | Constraints | Notes |
|---|---|---|---|
| id | uuid | PK | |
| stripe_event_id | text | unique, not null | Stripe `event.id` |
| event_type | text | not null | Example: `payment_intent.succeeded` |
| livemode | boolean | not null, default false | |
| related_order_id | uuid | FK -> orders.id, nullable | Optional link to order |
| related_payment_id | uuid | FK -> payments.id, nullable | Optional link to payment |
| payload_json | jsonb | not null | Must be validated as a JSON object before insert |
| processing_status | text | not null | `received`, `processed`, `ignored_duplicate`, `failed` |
| processed_at | timestamptz | nullable | Set after side effects complete |
| error_message | text | nullable | |
| created_at | timestamptz | not null | |
| updated_at | timestamptz | not null | |

### Indexes
- unique index on `stripe_event_id`
- index on `event_type`
- index on `processing_status`
- index on `related_order_id`
- index on `related_payment_id`

### 9.3 Payment Reference Rules
- For Stripe payments, `payments.provider_reference` must store the Stripe PaymentIntent id and must be unique when not null.
- COD records may leave `provider_reference` null or store an internal cash reference.
- No payment row may be inserted without a corresponding order.

### 9.4 JSONB Validation Contract
The following columns are control-data only and must never accept arbitrary client JSON:
- `measurement_template_fields.options_json`
- `measurement_presets.values_json`
- `orders.customer_address_snapshot`
- `order_items.selected_variant_snapshot`
- `order_status_history.metadata_json`
- `payments.raw_response_json`
- `site_settings.setting_value`
- `cms_pages.content_json`
- `cms_blocks.content_json`
- `activity_logs.metadata_json`

Rules:
- Validate each payload on the server against a strict schema before database write.
- Reject malformed or unexpected fields with a validation error.
- Prefer schema libraries such as Zod, Valibot, or JSON Schema validation in the API layer.
- Add basic database guards where practical, such as `jsonb_typeof(...) = 'object'` for object-shaped fields and `jsonb_typeof(...) = 'array'` for array-shaped fields.
