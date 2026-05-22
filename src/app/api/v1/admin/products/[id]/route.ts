import { withAdmin } from "@/server/middleware";
import { successResponse, errorResponse } from "@/lib/utils/api";
import { handleError } from "@/lib/utils/error";
import { prisma } from "@/server/db";
import { updateProductSchema } from "@/lib/validations/api";
import { Prisma } from "@/generated/prisma";
import { AppError } from "@/lib/utils/error";

export const PUT = withAdmin(async (request, auth, routeContext) => {
  try {
    const { id } = await routeContext.params;
    const body = await request.json();
    const validated = updateProductSchema.parse(body);

    const { images, ...productFields } = validated;

    const existing = await prisma.product.findUnique({
      where: { id, deletedAt: null }
    });

    if (!existing) {
      throw new AppError("Product not found", "NOT_FOUND", 404);
    }

    const updatedProduct = await prisma.$transaction(async (tx) => {
      // 1. Update images if provided
      if (images !== undefined) {
        await tx.productImage.deleteMany({
          where: { productId: id }
        });
        if (images.length > 0) {
          await tx.productImage.createMany({
            data: images.map(img => ({
              productId: id,
              url: img.url,
              altText: img.altText ?? null,
              sortOrder: img.sortOrder ?? 0
            }))
          });
        }
      }

      // 2. Prepare Decimal updates
      const basePrice = productFields.basePrice !== undefined 
        ? (productFields.basePrice !== null ? new Prisma.Decimal(productFields.basePrice) : null)
        : undefined;

      const minPrice = productFields.minPrice !== undefined 
        ? (productFields.minPrice !== null ? new Prisma.Decimal(productFields.minPrice) : null)
        : undefined;

      const maxPrice = productFields.maxPrice !== undefined 
        ? (productFields.maxPrice !== null ? new Prisma.Decimal(productFields.maxPrice) : null)
        : undefined;

      const budgetMin = productFields.budgetMin !== undefined 
        ? (productFields.budgetMin !== null ? new Prisma.Decimal(productFields.budgetMin) : null)
        : undefined;

      const budgetMax = productFields.budgetMax !== undefined 
        ? (productFields.budgetMax !== null ? new Prisma.Decimal(productFields.budgetMax) : null)
        : undefined;

      // 3. Update core product fields
      const updated = await tx.product.update({
        where: { id },
        data: {
          ...productFields,
          basePrice,
          minPrice,
          maxPrice,
          budgetMin,
          budgetMax,
          updatedBy: auth.user.id
        },
        include: {
          category: { select: { id: true, name: true } },
          template: { select: { id: true, name: true } },
          images: true
        }
      });

      // 4. Log the action
      await tx.activityLog.create({
        data: {
          actorUserId: auth.user.id,
          action: "UPDATE_PRODUCT",
          entityType: "Product",
          entityId: id,
          metadataJson: {
            name: updated.name,
            slug: updated.slug,
            status: updated.status
          }
        }
      });

      return updated;
    });

    const formatted = {
      ...updatedProduct,
      basePrice: updatedProduct.basePrice ? Number(updatedProduct.basePrice) : null,
      minPrice: updatedProduct.minPrice ? Number(updatedProduct.minPrice) : null,
      maxPrice: updatedProduct.maxPrice ? Number(updatedProduct.maxPrice) : null,
      budgetMin: updatedProduct.budgetMin ? Number(updatedProduct.budgetMin) : null,
      budgetMax: updatedProduct.budgetMax ? Number(updatedProduct.budgetMax) : null,
    };

    return successResponse(formatted);
  } catch (error) {
    const err = handleError(error);
    return errorResponse(err.message, err.code, err.status, err.details);
  }
});
