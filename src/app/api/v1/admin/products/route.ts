import { withAdmin } from "@/server/middleware";
import { successResponse, errorResponse } from "@/lib/utils/api";
import { handleError } from "@/lib/utils/error";
import { prisma } from "@/server/db";
import { getAdminProducts } from "@/server/admin.queries";
import { createProductSchema } from "@/lib/validations/api";
import { Prisma } from "@/generated/prisma";

export const GET = withAdmin(async () => {
  try {
    const products = await getAdminProducts();
    return successResponse(products);
  } catch (error) {
    const err = handleError(error);
    return errorResponse(err.message, err.code, err.status, err.details);
  }
});

export const POST = withAdmin(async (request, auth) => {
  try {
    const body = await request.json();
    const validated = createProductSchema.parse(body);

    const { images, ...productFields } = validated;

    const newProduct = await prisma.$transaction(async (tx) => {
      // Create product with optional nested images
      const created = await tx.product.create({
        data: {
          ...productFields,
          basePrice: productFields.basePrice !== undefined && productFields.basePrice !== null ? new Prisma.Decimal(productFields.basePrice) : null,
          minPrice: productFields.minPrice !== undefined && productFields.minPrice !== null ? new Prisma.Decimal(productFields.minPrice) : null,
          maxPrice: productFields.maxPrice !== undefined && productFields.maxPrice !== null ? new Prisma.Decimal(productFields.maxPrice) : null,
          budgetMin: productFields.budgetMin !== undefined && productFields.budgetMin !== null ? new Prisma.Decimal(productFields.budgetMin) : null,
          budgetMax: productFields.budgetMax !== undefined && productFields.budgetMax !== null ? new Prisma.Decimal(productFields.budgetMax) : null,
          createdBy: auth.user.id,
          images: images && images.length > 0 ? {
            create: images.map(img => ({
              url: img.url,
              altText: img.altText ?? null,
              sortOrder: img.sortOrder ?? 0
            }))
          } : undefined
        },
        include: {
          category: { select: { id: true, name: true } },
          template: { select: { id: true, name: true } },
          images: true
        }
      });

      // Log the activity
      await tx.activityLog.create({
        data: {
          actorUserId: auth.user.id,
          action: "CREATE_PRODUCT",
          entityType: "Product",
          entityId: created.id,
          metadataJson: {
            name: created.name,
            slug: created.slug,
            status: created.status
          }
        }
      });

      return created;
    });

    // Helper to format Decimal fields
    const formatted = {
      ...newProduct,
      basePrice: newProduct.basePrice ? Number(newProduct.basePrice) : null,
      minPrice: newProduct.minPrice ? Number(newProduct.minPrice) : null,
      maxPrice: newProduct.maxPrice ? Number(newProduct.maxPrice) : null,
      budgetMin: newProduct.budgetMin ? Number(newProduct.budgetMin) : null,
      budgetMax: newProduct.budgetMax ? Number(newProduct.budgetMax) : null,
    };

    return successResponse(formatted);
  } catch (error) {
    const err = handleError(error);
    return errorResponse(err.message, err.code, err.status, err.details);
  }
});
