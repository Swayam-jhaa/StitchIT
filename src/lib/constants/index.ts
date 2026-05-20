/**
 * Shared Constants for StitchIT Application
 */

/**
 * Customer and system visible order statuses
 */
export const ORDER_STATUS = {
  PLACED: "placed",
  PICKUP_SCHEDULED: "pickup_scheduled",
  UNDER_STITCHING: "under_stitching",
  OUT_FOR_DELIVERY: "out_for_delivery",
  DELIVERED: "delivered",
  CANCELLED: "cancelled",
  REFUND_REQUESTED: "refund_requested",
  QUOTE_PENDING: "quote_pending",
  QUOTE_SHARED: "quote_shared",
  QUOTE_APPROVED: "quote_approved",
  QUOTE_REJECTED: "quote_rejected",
} as const;

export type OrderStatus = typeof ORDER_STATUS[keyof typeof ORDER_STATUS];

/**
 * Payment statuses for Stripe and COD transactions
 */
export const PAYMENT_STATUS = {
  PENDING: "pending",
  AUTHORIZED: "authorized",
  PAID: "paid",
  FAILED: "failed",
  REFUNDED: "refunded",
  PARTIALLY_REFUNDED: "partially_refunded",
} as const;

export type PaymentStatus = typeof PAYMENT_STATUS[keyof typeof PAYMENT_STATUS];

/**
 * User roles for access control
 */
export const USER_ROLE = {
  CUSTOMER: "customer",
  SUPER_ADMIN: "super_admin",
  FINANCE: "finance",
  CONTENT_EDITOR: "content_editor",
} as const;

export type UserRole = typeof USER_ROLE[keyof typeof USER_ROLE];

/**
 * Order types
 */
export const ORDER_TYPE = {
  READY_MADE: "ready_made",
  ALTERATION: "alteration",
  REPAIR: "repair",
} as const;

export type OrderType = typeof ORDER_TYPE[keyof typeof ORDER_TYPE];

/**
 * Authentication configuration
 */
export const AUTH = {
  OTP_EXPIRY_MS: 5 * 60 * 1000, // 5 minutes
  OTP_MAX_ATTEMPTS: 5,
  SESSION_EXPIRY_MS: 30 * 24 * 60 * 60 * 1000, // 30 days
  SESSION_COOKIE_NAME: "stitchit_session",
  MOCK_OTP: "123456",
} as const;

/**
 * Rate limiting configuration
 */
export const RATE_LIMIT = {
  OTP_REQUEST: { limit: 5, windowMs: 10 * 60 * 1000 }, // 5 per 10 min
  OTP_VERIFY: { limit: 10, windowMs: 10 * 60 * 1000 }, // 10 per 10 min
} as const;
