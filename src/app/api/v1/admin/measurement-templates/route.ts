import { withAdmin } from "@/server/middleware";
import { successResponse, errorResponse } from "@/lib/utils/api";
import { handleError } from "@/lib/utils/error";
import { prisma } from "@/server/db";
import { getAdminMeasurementTemplates } from "@/server/admin.queries";
import { createMeasurementTemplateSchema, createMeasurementTemplateFieldSchema } from "@/lib/validations/api";
import { z } from "zod";
import { Prisma } from "@/generated/prisma";

const postSchema = createMeasurementTemplateSchema.extend({
  fields: z.array(createMeasurementTemplateFieldSchema).optional()
});

export const GET = withAdmin(async () => {
  try {
    const templates = await getAdminMeasurementTemplates();
    return successResponse(templates);
  } catch (error) {
    const err = handleError(error);
    return errorResponse(err.message, err.code, err.status, err.details);
  }
});

export const POST = withAdmin(async (request, auth) => {
  try {
    const body = await request.json();
    const validated = postSchema.parse(body);
    const { fields, ...templateFields } = validated;

    const newTemplate = await prisma.$transaction(async (tx) => {
      // 1. Create Template
      const created = await tx.measurementTemplate.create({
        data: {
          ...templateFields,
          fields: fields && fields.length > 0 ? {
            create: fields.map(f => ({
              fieldKey: f.fieldKey,
              fieldLabel: f.fieldLabel,
              fieldType: f.fieldType,
              unit: f.unit ?? null,
              isRequired: f.isRequired ?? true,
              minValue: f.minValue !== undefined && f.minValue !== null ? new Prisma.Decimal(f.minValue) : null,
              maxValue: f.maxValue !== undefined && f.maxValue !== null ? new Prisma.Decimal(f.maxValue) : null,
              optionsJson: f.optionsJson ? JSON.parse(JSON.stringify(f.optionsJson)) : null,
              helpText: f.helpText ?? null,
              sortOrder: f.sortOrder ?? 0,
              isActive: f.isActive ?? true
            }))
          } : undefined
        },
        include: {
          category: { select: { id: true, name: true } },
          fields: true
        }
      });

      // 2. Log activity
      await tx.activityLog.create({
        data: {
          actorUserId: auth.user.id,
          action: "CREATE_MEASUREMENT_TEMPLATE",
          entityType: "MeasurementTemplate",
          entityId: created.id,
          metadataJson: {
            name: created.name,
            slug: created.slug
          }
        }
      });

      return created;
    });

    return successResponse(newTemplate);
  } catch (error) {
    const err = handleError(error);
    return errorResponse(err.message, err.code, err.status, err.details);
  }
});
