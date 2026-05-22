import { withAdmin } from "@/server/middleware";
import { successResponse, errorResponse } from "@/lib/utils/api";
import { handleError } from "@/lib/utils/error";
import { prisma } from "@/server/db";
import { updateMeasurementTemplateSchema, createMeasurementTemplateFieldSchema } from "@/lib/validations/api";
import { z } from "zod";
import { Prisma } from "@/generated/prisma";
import { AppError } from "@/lib/utils/error";

const putSchema = updateMeasurementTemplateSchema.extend({
  fields: z.array(createMeasurementTemplateFieldSchema).optional()
});

export const PUT = withAdmin(async (request, auth, routeContext) => {
  try {
    const { id } = await routeContext.params;
    const body = await request.json();
    const validated = putSchema.parse(body);
    const { fields, ...templateFields } = validated;

    const existing = await prisma.measurementTemplate.findUnique({
      where: { id, deletedAt: null }
    });

    if (!existing) {
      throw new AppError("Measurement template not found", "NOT_FOUND", 404);
    }

    const updatedTemplate = await prisma.$transaction(async (tx) => {
      // 1. Update core template fields
      await tx.measurementTemplate.update({
        where: { id },
        data: {
          ...templateFields
        },
        include: {
          category: { select: { id: true, name: true } },
          fields: true
        }
      });

      // 2. If fields array is provided, delete all old fields and create new ones
      if (fields !== undefined) {
        await tx.measurementTemplateField.deleteMany({
          where: { templateId: id }
        });

        if (fields.length > 0) {
          await tx.measurementTemplateField.createMany({
            data: fields.map(f => ({
              templateId: id,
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
          });
        }
      }

      // Fetch template with updated fields to return
      const finalTemplate = await tx.measurementTemplate.findUnique({
        where: { id },
        include: {
          category: { select: { id: true, name: true } },
          fields: {
            orderBy: { sortOrder: "asc" }
          }
        }
      });

      // 3. Log activity
      await tx.activityLog.create({
        data: {
          actorUserId: auth.user.id,
          action: "UPDATE_MEASUREMENT_TEMPLATE",
          entityType: "MeasurementTemplate",
          entityId: id,
          metadataJson: {
            name: finalTemplate?.name,
            slug: finalTemplate?.slug,
            fieldsCount: fields?.length
          }
        }
      });

      return finalTemplate;
    });

    return successResponse(updatedTemplate);
  } catch (error) {
    const err = handleError(error);
    return errorResponse(err.message, err.code, err.status, err.details);
  }
});
