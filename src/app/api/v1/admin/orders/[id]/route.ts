import { withAdmin } from "@/server/middleware";
import { successResponse, errorResponse } from "@/lib/utils/api";
import { handleError } from "@/lib/utils/error";
import {
  updateOrderStatusAdmin,
  updateAlterationQuoteAdmin,
  rejectAlterationQuoteAdmin,
  updateCustomDesignQuoteAdmin,
  rejectCustomDesignQuoteAdmin
} from "@/server/admin.queries";
import { updateOrderStatusSchema, adminQuoteUpdateSchema, adminQuoteRejectSchema } from "@/lib/validations/api";
import { prisma } from "@/server/db";
import { OrderType } from "@/generated/prisma";

export const PUT = withAdmin(async (request, auth, routeContext) => {
  try {
    const { id } = await routeContext.params;
    const body = await request.json();

    const order = await prisma.order.findUnique({
      where: { id },
      select: { orderType: true },
    });

    if (!order) {
      return errorResponse("Order not found", "NOT_FOUND", 404);
    }

    if ("status" in body) {
      // Order status transition
      const validated = updateOrderStatusSchema.parse(body);
      const updated = await updateOrderStatusAdmin(
        id,
        validated.status,
        auth.user.id,
        validated.reason ?? undefined
      );
      return successResponse(updated);
    } else if ("rejectQuote" in body) {
      // Quote rejection
      const validated = adminQuoteRejectSchema.parse(body);
      let updated;
      if (order.orderType === OrderType.custom_design) {
        updated = await rejectCustomDesignQuoteAdmin(
          id,
          validated.reason,
          auth.user.id
        );
      } else {
        updated = await rejectAlterationQuoteAdmin(
          id,
          validated.reason,
          auth.user.id
        );
      }
      return successResponse(updated);
    } else if ("quoteAmount" in body) {
      // Quote sharing
      const validated = adminQuoteUpdateSchema.parse(body);
      let updated;
      if (order.orderType === OrderType.custom_design) {
        updated = await updateCustomDesignQuoteAdmin(
          id,
          validated.quoteAmount,
          validated.notes ?? null,
          auth.user.id
        );
      } else {
        updated = await updateAlterationQuoteAdmin(
          id,
          validated.quoteAmount,
          validated.notes ?? null,
          auth.user.id
        );
      }
      return successResponse(updated);
    } else {
      return errorResponse("Invalid request payload", "VALIDATION_ERROR", 400);
    }
  } catch (error) {
    const err = handleError(error);
    return errorResponse(err.message, err.code, err.status, err.details);
  }
});
