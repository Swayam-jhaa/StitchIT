import { z } from "zod";
import { AppError } from "../utils/error";
import {
  RoleSlug,
  ProductStatus,
  VariantStatus,
  MediaEntityType,
  PricingType,
  DeliveryRuleType,
  MeasurementFieldType,
  MeasurementUnit,
  OrderType,
  OrderStatus,
  PaymentMethod,
  CmsPageStatus,
  BannerStatus,
  FaqStatus,
  TestimonialStatus,
} from "@/generated/prisma";

// ==========================================
// COMMON / REUSABLE SCHEMAS
// ==========================================

export const phoneSchema = z
  .string()
  .regex(/^\d{10,15}$/, "Invalid phone format. Must be digits only, between 10 and 15 characters, including country code.");

// Preprocess query helpers
const booleanQuerySchema = z.preprocess((val) => {
  if (val === "true" || val === true) return true;
  if (val === "false" || val === false) return false;
  return undefined;
}, z.boolean().optional());

const numericQuerySchema = (defaultValue: number) =>
  z.preprocess((val) => {
    if (typeof val === "string") {
      const parsed = parseInt(val, 10);
      return isNaN(parsed) ? defaultValue : parsed;
    }
    if (typeof val === "number") return val;
    return defaultValue;
  }, z.number().int().positive().default(defaultValue));

// ==========================================
// JSONB / STRICT DATABASE SCHEMAS
// ==========================================

/**
 * Strict schema for MeasurementTemplateField options_json.
 * Structure representing selection options for fields like size, fit types, etc.
 */
export const measurementTemplateFieldOptionsSchema = z.object({
  choices: z.array(z.string().min(1, "Choice option cannot be empty")),
});

/**
 * Strict schema for MeasurementPreset values_json.
 * Key-value mapping of field keys to predefined values.
 */
export const measurementPresetValuesSchema = z.record(
  z.string().min(1),
  z.number().positive("Preset measurement must be positive")
);

/**
 * Strict schema for Address Snapshots stored inside Orders.
 */
export const customerAddressSnapshotSchema = z.object({
  label: z.string().min(1),
  recipientName: z.string().min(1),
  phone: z.string(),
  line1: z.string().min(1),
  line2: z.string().nullable().optional(),
  landmark: z.string().nullable().optional(),
  city: z.string().min(1),
  state: z.string().min(1),
  pincode: z.string().min(3).max(10),
});

/**
 * Strict schema for Product Variant Snapshots stored inside OrderItems.
 */
export const selectedVariantSnapshotSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1),
  sku: z.string().nullable().optional(),
  colorName: z.string().nullable().optional(),
  colorHex: z.string().nullable().optional(),
  extraPrice: z.number().nonnegative(),
  imageUrl: z.string().nullable().optional(),
  status: z.nativeEnum(VariantStatus),
});

/**
 * Strict schema for OrderStatusHistory metadata_json.
 */
export const orderStatusHistoryMetadataSchema = z
  .object({
    ipAddress: z.string().optional(),
    userAgent: z.string().optional(),
    notes: z.string().optional(),
  })
  .catchall(z.any());

/**
 * Strict schema for Payment raw_response_json.
 */
export const paymentRawResponseSchema = z.record(z.string(), z.any());

/**
 * Strict schema for SiteSetting setting_value.
 */
export const siteSettingValueSchema = z.union([
  z.object({
    whatsappNumber: z.string(),
    pricePolicyDefaults: z.record(z.string(), z.any()).optional(),
    deliveryEstimates: z.record(z.string(), z.any()).optional(),
    budgetRanges: z.record(z.string(), z.any()).optional(),
    supportInfo: z.record(z.string(), z.any()).optional(),
    storeHours: z.record(z.string(), z.any()).optional(),
    serviceAreaNotes: z.string().optional(),
  }),
  z.record(z.string(), z.any()),
]);

/**
 * Strict schema for CmsPage content_json.
 */
export const cmsPageContentSchema = z.object({
  sections: z.array(
    z.object({
      type: z.string(),
      title: z.string().optional(),
      content: z.record(z.string(), z.any()).optional(),
    })
  ),
});

/**
 * Strict schema for CmsBlock content_json.
 */
export const cmsBlockContentSchema = z.object({
  title: z.string().optional(),
  subtitle: z.string().optional(),
  body: z.string().optional(),
  ctaText: z.string().optional(),
  ctaUrl: z.string().optional(),
  mediaUrl: z.string().optional(),
  items: z.array(z.record(z.string(), z.any())).optional(),
});

/**
 * Strict schema for ActivityLog metadata_json.
 */
export const activityLogMetadataSchema = z.record(z.string(), z.any());

/**
 * Strict schema for StripeWebhookEvent payload_json.
 */
export const stripeWebhookEventPayloadSchema = z.record(z.string(), z.any());

// ==========================================
// AUTH SCHEMAS
// ==========================================

export const requestOtpSchema = z.object({
  phone: phoneSchema,
});

export const verifyOtpSchema = z.object({
  phone: phoneSchema,
  otp: z.string().min(4).max(8, "OTP length must be between 4 and 8 characters"),
});

export const userProfileSchema = z.object({
  id: z.string().uuid(),
  fullName: z.string(),
  phone: phoneSchema,
  role: z.nativeEnum(RoleSlug),
});

// ==========================================
// CATALOG SCHEMAS
// ==========================================

export const listCategoriesQuerySchema = z.object({
  activeOnly: booleanQuerySchema,
  parentId: z.string().uuid().optional(),
});

export const listProductsQuerySchema = z.object({
  categoryId: z.string().uuid().optional(),
  search: z.string().optional(),
  featured: booleanQuerySchema,
  status: z.nativeEnum(ProductStatus).optional(),
  page: numericQuerySchema(1),
  limit: numericQuerySchema(20),
  sortBy: z.enum(["createdAt", "price", "popular"]).optional().default("createdAt"),
  sortOrder: z.enum(["asc", "desc"]).optional().default("desc"),
});

// ==========================================
// CUSTOMER MEASUREMENT SCHEMAS
// ==========================================

export const createMeasurementProfileSchema = z.object({
  templateId: z.string().uuid(),
  profileName: z.string().min(1, "Profile name is required"),
  isDefault: z.boolean().optional().default(false),
  values: z
    .array(
      z.object({
        fieldKey: z.string().min(1),
        valueNumber: z.number().positive("Measurement value must be positive"),
        valueText: z.string().optional().nullable(),
        unit: z.nativeEnum(MeasurementUnit).optional().nullable(),
      })
    )
    .min(1, "At least one measurement value is required"),
});

export const updateMeasurementProfileSchema = createMeasurementProfileSchema
  .partial()
  .omit({ templateId: true });

// ==========================================
// ADDRESS SCHEMAS
// ==========================================

export const createAddressSchema = z.object({
  label: z.string().min(1, "Label is required"),
  recipientName: z.string().min(1, "Recipient name is required"),
  phone: phoneSchema,
  line1: z.string().min(1, "Address line 1 is required"),
  line2: z.string().optional().nullable(),
  landmark: z.string().optional().nullable(),
  city: z.string().min(1, "City is required"),
  state: z.string().min(1, "State is required"),
  pincode: z.string().min(5).max(10, "Pincode must be between 5 and 10 characters"),
  isDefault: z.boolean().optional().default(false),
});

export const updateAddressSchema = createAddressSchema.partial();

// ==========================================
// READY-MADE ORDER SCHEMAS
// ==========================================

export const createReadyMadeOrderSchema = z.object({
  items: z
    .array(
      z.object({
        productId: z.string().uuid(),
        variantId: z.string().uuid().optional().nullable(),
        quantity: z.number().int().positive().default(1),
        measurementProfileId: z.string().uuid().optional().nullable(),
      })
    )
    .min(1, "Order must contain at least one item"),
  addressId: z.string().uuid(),
  paymentMethod: z.nativeEnum(PaymentMethod),
});

export const listOrdersQuerySchema = z.object({
  status: z.nativeEnum(OrderStatus).optional(),
  type: z.nativeEnum(OrderType).optional(),
  page: numericQuerySchema(1),
  limit: numericQuerySchema(20),
});

export const cancelOrderSchema = z.object({
  reason: z.string().min(1, "Reason is required"),
});

export const leaveRatingSchema = z.object({
  rating: z.number().int().min(1).max(5, "Rating must be between 1 and 5"),
  comment: z.string().optional().nullable(),
});

// ==========================================
// ALTERATION / REPAIR SCHEMAS
// ==========================================

export const createServiceRequestSchema = z.object({
  serviceType: z.enum([OrderType.alteration, OrderType.repair]),
  itemType: z.string().min(1, "Item type is required"),
  issueType: z.string().min(1, "Issue type is required"),
  description: z.string().min(1, "Description is required"),
  addressId: z.string().uuid(),
  paymentMethod: z.nativeEnum(PaymentMethod).default(PaymentMethod.cod),
  photos: z.array(z.string().uuid()).min(1, "At least one photo upload is required"),
});

export const adminQuoteUpdateSchema = z.object({
  quoteAmount: z.number().positive("Quote amount must be positive"),
  notes: z.string().optional().nullable(),
});

export const adminQuoteRejectSchema = z.object({
  rejectQuote: z.literal(true),
  reason: z.string().min(1, "Reason is required"),
});

// ==========================================
// CUSTOM DESIGN SCHEMAS
// ==========================================

export const createCustomDesignSchema = z.object({
  fabricSource: z.enum(["CUSTOMER", "STITCHIT"]),
  selectedFabricName: z.string().optional().nullable(),
  itemType: z.string().min(1, "Item type is required"),
  description: z.string().min(1, "Description is required"),
  addressId: z.string().uuid(),
  paymentMethod: z.nativeEnum(PaymentMethod).default(PaymentMethod.cod),
  photos: z.array(z.string().uuid()).min(1, "At least one photo upload is required"),
  measurementProfileId: z.string().uuid().optional().nullable(),
});

// ==========================================
// REFERRAL SYSTEM SCHEMAS
// ==========================================

export const applyReferralCodeSchema = z.object({
  code: z.string().min(1, "Referral code is required").toUpperCase().trim(),
});

export const createReferralCampaignSchema = z.object({
  campaignName: z.string().min(1, "Campaign name is required"),
  code: z.string().min(1, "Referral code is required").toUpperCase().trim(),
  discountPercentage: z.number().min(0).max(100).optional().nullable(),
  expiresAt: z
    .union([z.string(), z.date()])
    .pipe(z.coerce.date())
    .optional()
    .nullable(),
  metadataJson: z.record(z.string(), z.any()).optional().nullable(),
});

// ==========================================
// PAYMENT SCHEMAS
// ==========================================

export const createStripeIntentSchema = z.object({
  orderId: z.string().uuid(),
});

// ==========================================
// ORDER STATUS SCHEMAS
// ==========================================

export const updateOrderStatusSchema = z.object({
  status: z.nativeEnum(OrderStatus),
  reason: z.string().optional().nullable(),
});

// ==========================================
// ADMIN CATALOG SCHEMAS
// ==========================================

export const createCategorySchema = z.object({
  name: z.string().min(1, "Name is required"),
  slug: z
    .string()
    .min(1, "Slug is required")
    .regex(/^[a-z0-9-]+$/, "Slug must be lowercase alphanumeric with hyphens"),
  parentId: z.string().uuid().optional().nullable(),
  description: z.string().optional().nullable(),
  sortOrder: z.number().int().optional().default(0),
  isActive: z.boolean().optional().default(true),
});

export const updateCategorySchema = createCategorySchema.partial();

export const flexibleImageUrlSchema = z.string().refine(
  (val) => {
    // Prevent malicious protocols (XSS)
    if (/^\s*javascript:/i.test(val)) return false;

    try {
      const url = new URL(val);
      // Strictly allow only http and https protocols for absolute URLs
      return url.protocol === "http:" || url.protocol === "https:";
    } catch (_) {
      const isRelative = /^\.?\.?\//.test(val);
      const endsWithImageExt = /\.(jpeg|jpg|png|webp|svg|gif|bmp|tiff)$/i.test(val);
      return isRelative || endsWithImageExt;
    }
  },
  {
    message: "Invalid image URL or file path (must start with http://, https://, or '/' and end with/be a valid format)",
  }
);

export const createProductSchema = z.object({
  name: z.string().min(1, "Name is required"),
  slug: z
    .string()
    .min(1, "Slug is required")
    .regex(/^[a-z0-9-]+$/, "Slug must be lowercase alphanumeric with hyphens"),
  categoryId: z.string().uuid().optional().nullable(),
  templateId: z.string().uuid().optional().nullable(),
  pricingType: z.nativeEnum(PricingType).default(PricingType.fixed),
  basePrice: z.number().nonnegative().optional().nullable(),
  minPrice: z.number().nonnegative().optional().nullable(),
  maxPrice: z.number().nonnegative().optional().nullable(),
  deliveryRuleType: z.nativeEnum(DeliveryRuleType).default(DeliveryRuleType.fixed_days),
  deliveryDaysMin: z.number().int().nonnegative().optional().nullable(),
  deliveryDaysMax: z.number().int().nonnegative().optional().nullable(),
  budgetMin: z.number().nonnegative().optional().nullable(),
  budgetMax: z.number().nonnegative().optional().nullable(),
  isFeatured: z.boolean().optional().default(false),
  sortOrder: z.number().int().optional().default(0),
  description: z.string().optional().nullable(),
  shortDescription: z.string().optional().nullable(),
  status: z.nativeEnum(ProductStatus).default(ProductStatus.draft),
  images: z
    .array(
      z.object({
        url: flexibleImageUrlSchema,
        altText: z.string().optional().nullable(),
        sortOrder: z.number().int().optional().default(0),
      })
    )
    .optional(),
});

export const updateProductSchema = createProductSchema.partial();

export const createVariantSchema = z.object({
  name: z.string().min(1, "Name is required"),
  sku: z.string().optional().nullable(),
  colorName: z.string().optional().nullable(),
  colorHex: z
    .string()
    .regex(/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/, "Invalid hex color")
    .optional()
    .nullable(),
  extraPrice: z.number().default(0),
  imageUrl: flexibleImageUrlSchema.optional().nullable(),
  status: z.nativeEnum(VariantStatus).default(VariantStatus.active),
  sortOrder: z.number().int().optional().default(0),
});

export const updateVariantSchema = createVariantSchema.partial();

// ==========================================
// ADMIN MEASUREMENT SCHEMAS
// ==========================================

export const createMeasurementTemplateSchema = z.object({
  name: z.string().min(1, "Name is required"),
  slug: z
    .string()
    .min(1, "Slug is required")
    .regex(/^[a-z0-9-]+$/, "Slug must be lowercase alphanumeric with hyphens"),
  categoryId: z.string().uuid().optional().nullable(),
  unit: z.nativeEnum(MeasurementUnit).default(MeasurementUnit.inch),
  description: z.string().optional().nullable(),
  isActive: z.boolean().optional().default(true),
});

export const updateMeasurementTemplateSchema = createMeasurementTemplateSchema.partial();

export const createMeasurementTemplateFieldSchema = z.object({
  fieldKey: z
    .string()
    .min(1, "Field key is required")
    .regex(/^[a-z0-9_]+$/, "Field key must be lowercase alphanumeric and underscores only"),
  fieldLabel: z.string().min(1, "Field label is required"),
  fieldType: z.nativeEnum(MeasurementFieldType),
  unit: z.nativeEnum(MeasurementUnit).optional().nullable(),
  isRequired: z.boolean().optional().default(true),
  minValue: z.number().positive().optional().nullable(),
  maxValue: z.number().positive().optional().nullable(),
  optionsJson: measurementTemplateFieldOptionsSchema.optional().nullable(),
  helpText: z.string().optional().nullable(),
  sortOrder: z.number().int().optional().default(0),
  isActive: z.boolean().optional().default(true),
});

export const updateMeasurementTemplateFieldSchema = createMeasurementTemplateFieldSchema.partial();

export const createMeasurementPresetSchema = z.object({
  presetName: z.string().min(1, "Preset name is required"),
  presetCode: z.string().min(1, "Preset code is required").toUpperCase(),
  valuesJson: measurementPresetValuesSchema,
  isActive: z.boolean().optional().default(true),
});

export const updateMeasurementPresetSchema = createMeasurementPresetSchema.partial();

// ==========================================
// CMS SCHEMAS
// ==========================================

export const createCmsPageSchema = z.object({
  slug: z
    .string()
    .min(1, "Slug is required")
    .regex(/^[a-z0-9-]+$/, "Slug must be lowercase alphanumeric with hyphens"),
  title: z.string().min(1, "Title is required"),
  status: z.nativeEnum(CmsPageStatus).default(CmsPageStatus.draft),
  seoTitle: z.string().optional().nullable(),
  seoDescription: z.string().optional().nullable(),
  contentJson: cmsPageContentSchema,
});

export const updateCmsPageSchema = createCmsPageSchema.partial();

export const createCmsBlockSchema = z.object({
  pageId: z.string().uuid().optional().nullable(),
  blockKey: z.string().min(1, "Block key is required"),
  blockType: z.string().min(1, "Block type is required"),
  contentJson: cmsBlockContentSchema,
  sortOrder: z.number().int().optional().default(0),
  isActive: z.boolean().optional().default(true),
});

export const createBannerSchema = z.object({
  title: z.string().min(1, "Title is required"),
  subtitle: z.string().optional().nullable(),
  ctaText: z.string().optional().nullable(),
  ctaUrl: z.string().optional().nullable(),
  desktopMediaAssetId: z.string().uuid().optional().nullable(),
  mobileMediaAssetId: z.string().uuid().optional().nullable(),
  status: z.nativeEnum(BannerStatus).default(BannerStatus.active),
  sortOrder: z.number().int().optional().default(0),
  startAt: z
    .union([z.string(), z.date()])
    .pipe(z.coerce.date())
    .optional()
    .nullable(),
  endAt: z
    .union([z.string(), z.date()])
    .pipe(z.coerce.date())
    .optional()
    .nullable(),
});

export const createFaqSchema = z.object({
  question: z.string().min(1, "Question is required"),
  answer: z.string().min(1, "Answer is required"),
  sortOrder: z.number().int().optional().default(0),
  status: z.nativeEnum(FaqStatus).default(FaqStatus.active),
});

export const createTestimonialSchema = z.object({
  userId: z.string().uuid().optional().nullable(),
  customerName: z.string().min(1, "Customer name is required"),
  rating: z.number().int().min(1).max(5),
  comment: z.string().min(1, "Comment is required"),
  status: z.nativeEnum(TestimonialStatus).default(TestimonialStatus.active),
  sortOrder: z.number().int().optional().default(0),
});

// ==========================================
// BUSINESS SETTINGS SCHEMAS
// ==========================================

export const updateSiteSettingsSchema = z.object({
  whatsappNumber: z
    .string()
    .min(10, "WhatsApp number must be at least 10 digits")
    .regex(/^\d+$/, "WhatsApp number must contain only digits"),
  pricePolicyDefaults: z.record(z.string(), z.any()).optional(),
  deliveryEstimates: z.record(z.string(), z.any()).optional(),
  budgetRanges: z.record(z.string(), z.any()).optional(),
  supportInfo: z.record(z.string(), z.any()).optional(),
  storeHours: z.record(z.string(), z.any()).optional(),
  serviceAreaNotes: z.string().optional().nullable(),
});

// ==========================================
// FILE UPLOAD SCHEMAS
// ==========================================

export const createUploadPresignSchema = z.object({
  fileName: z.string().min(1, "File name is required"),
  mimeType: z.string().regex(/^image\/(jpeg|png|webp|gif|jpg)$/, "Only image files are allowed"),
  entityType: z.nativeEnum(MediaEntityType),
});

export const confirmUploadSchema = z.object({
  entityType: z.nativeEnum(MediaEntityType),
  entityId: z.string().uuid(),
  publicUrl: z.string().url("Invalid public URL"),
  storageKey: z.string().min(1, "Storage key is required"),
});

// ==========================================
// INFERRED TYPES EXPORTS
// ==========================================

export type RequestOtpInput = z.infer<typeof requestOtpSchema>;
export type VerifyOtpInput = z.infer<typeof verifyOtpSchema>;
export type UserProfileResponse = z.infer<typeof userProfileSchema>;

export type ListCategoriesQuery = z.infer<typeof listCategoriesQuerySchema>;
export type ListProductsQuery = z.infer<typeof listProductsQuerySchema>;

export type CreateMeasurementProfileInput = z.infer<typeof createMeasurementProfileSchema>;
export type UpdateMeasurementProfileInput = z.infer<typeof updateMeasurementProfileSchema>;

export type CreateAddressInput = z.infer<typeof createAddressSchema>;
export type UpdateAddressInput = z.infer<typeof updateAddressSchema>;

export type CreateReadyMadeOrderInput = z.infer<typeof createReadyMadeOrderSchema>;
export type ListOrdersQuery = z.infer<typeof listOrdersQuerySchema>;
export type CancelOrderInput = z.infer<typeof cancelOrderSchema>;
export type LeaveRatingInput = z.infer<typeof leaveRatingSchema>;

export type CreateServiceRequestInput = z.infer<typeof createServiceRequestSchema>;
export type AdminQuoteUpdateInput = z.infer<typeof adminQuoteUpdateSchema>;
export type AdminQuoteRejectInput = z.infer<typeof adminQuoteRejectSchema>;

export type CreateStripeIntentInput = z.infer<typeof createStripeIntentSchema>;

export type UpdateOrderStatusInput = z.infer<typeof updateOrderStatusSchema>;

export type CreateCategoryInput = z.infer<typeof createCategorySchema>;
export type UpdateCategoryInput = z.infer<typeof updateCategorySchema>;

export type CreateProductInput = z.infer<typeof createProductSchema>;
export type UpdateProductInput = z.infer<typeof updateProductSchema>;

export type CreateVariantInput = z.infer<typeof createVariantSchema>;
export type UpdateVariantInput = z.infer<typeof updateVariantSchema>;

export type CreateMeasurementTemplateInput = z.infer<typeof createMeasurementTemplateSchema>;
export type UpdateMeasurementTemplateInput = z.infer<typeof updateMeasurementTemplateSchema>;

export type CreateMeasurementTemplateFieldInput = z.infer<typeof createMeasurementTemplateFieldSchema>;
export type UpdateMeasurementTemplateFieldInput = z.infer<typeof updateMeasurementTemplateFieldSchema>;

export type CreateMeasurementPresetInput = z.infer<typeof createMeasurementPresetSchema>;
export type UpdateMeasurementPresetInput = z.infer<typeof updateMeasurementPresetSchema>;

export type CreateCmsPageInput = z.infer<typeof createCmsPageSchema>;
export type UpdateCmsPageInput = z.infer<typeof updateCmsPageSchema>;

export type CreateCmsBlockInput = z.infer<typeof createCmsBlockSchema>;

export type CreateBannerInput = z.infer<typeof createBannerSchema>;
export type CreateFaqInput = z.infer<typeof createFaqSchema>;
export type CreateTestimonialInput = z.infer<typeof createTestimonialSchema>;

export type UpdateSiteSettingsInput = z.infer<typeof updateSiteSettingsSchema>;

export type CreateUploadPresignInput = z.infer<typeof createUploadPresignSchema>;
export type ConfirmUploadInput = z.infer<typeof confirmUploadSchema>;

export type CreateCustomDesignInput = z.infer<typeof createCustomDesignSchema>;
export type ApplyReferralCodeInput = z.infer<typeof applyReferralCodeSchema>;
export type CreateReferralCampaignInput = z.infer<typeof createReferralCampaignSchema>;

// Strict JSONB structural types
export type MeasurementTemplateFieldOptions = z.infer<typeof measurementTemplateFieldOptionsSchema>;
export type MeasurementPresetValues = z.infer<typeof measurementPresetValuesSchema>;
export type CustomerAddressSnapshot = z.infer<typeof customerAddressSnapshotSchema>;
export type SelectedVariantSnapshot = z.infer<typeof selectedVariantSnapshotSchema>;
export type OrderStatusHistoryMetadata = z.infer<typeof orderStatusHistoryMetadataSchema>;
export type PaymentRawResponse = z.infer<typeof paymentRawResponseSchema>;
export type SiteSettingValue = z.infer<typeof siteSettingValueSchema>;
export type CmsPageContent = z.infer<typeof cmsPageContentSchema>;
export type CmsBlockContent = z.infer<typeof cmsBlockContentSchema>;
export type ActivityLogMetadata = z.infer<typeof activityLogMetadataSchema>;
export type StripeWebhookEventPayload = z.infer<typeof stripeWebhookEventPayloadSchema>;

// ==========================================
// STRICT DATABASE/JSONB VALIDATION UTILITY
// ==========================================

/**
 * Utility to validate JSONB data strictly using a Zod schema.
 * Rejects with a structured AppError (VALIDATION_ERROR) on failure.
 */
export function validateJSONB<T>(schema: z.Schema<T>, data: unknown): T {
  try {
    return schema.parse(data);
  } catch (error) {
    if (error instanceof z.ZodError) {
      throw new AppError(
        "Malformed JSONB database value or payload",
        "VALIDATION_ERROR",
        400,
        error.flatten()
      );
    }
    throw error;
  }
}
