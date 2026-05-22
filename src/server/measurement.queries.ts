import "server-only";
import { prisma } from "./db";
import type {
  CreateMeasurementProfileInput,
  UpdateMeasurementProfileInput,
} from "@/lib/validations/api";
import { AppError } from "@/lib/utils/error";

/**
 * Fetch all active measurement templates with category info.
 */
export async function getActiveMeasurementTemplates() {
  const templates = await prisma.measurementTemplate.findMany({
    where: { isActive: true, deletedAt: null },
    include: {
      category: { select: { id: true, name: true, slug: true } },
      _count: { select: { fields: true } },
    },
    orderBy: { name: "asc" },
  });
  return templates;
}

/**
 * Fetch a single template by slug with its fields and presets.
 */
export async function getMeasurementTemplateBySlug(slug: string) {
  const template = await prisma.measurementTemplate.findUnique({
    where: { slug },
    include: {
      category: { select: { id: true, name: true, slug: true } },
      fields: {
        where: { isActive: true },
        orderBy: { sortOrder: "asc" },
      },
      presets: {
        where: { isActive: true },
        orderBy: { presetName: "asc" },
      },
    },
  });

  if (!template || !template.isActive || template.deletedAt) {
    throw new AppError("Measurement template not found", "NOT_FOUND", 404);
  }

  return {
    ...template,
    fields: template.fields.map((f) => ({
      ...f,
      minValue: f.minValue ? Number(f.minValue) : null,
      maxValue: f.maxValue ? Number(f.maxValue) : null,
    })),
  };
}

/**
 * List user's active measurement profiles.
 */
export async function getUserMeasurementProfiles(userId: string) {
  const profiles = await prisma.userMeasurementProfile.findMany({
    where: { userId, status: "active" },
    include: {
      template: { select: { id: true, name: true, slug: true, unit: true } },
      values: { orderBy: { fieldKey: "asc" } },
    },
    orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }],
  });

  return profiles.map((p) => ({
    ...p,
    values: p.values.map((v) => ({
      ...v,
      valueNumber: v.valueNumber ? Number(v.valueNumber) : null,
    })),
  }));
}

/**
 * Get a single measurement profile with values.
 */
export async function getUserMeasurementProfile(
  userId: string,
  profileId: string
) {
  const profile = await prisma.userMeasurementProfile.findFirst({
    where: { id: profileId, userId, status: "active" },
    include: {
      template: {
        include: {
          fields: { where: { isActive: true }, orderBy: { sortOrder: "asc" } },
          presets: { where: { isActive: true } },
        },
      },
      values: { orderBy: { fieldKey: "asc" } },
    },
  });

  if (!profile) {
    throw new AppError("Measurement profile not found", "NOT_FOUND", 404);
  }

  return {
    ...profile,
    template: {
      ...profile.template,
      fields: profile.template.fields.map((f) => ({
        ...f,
        minValue: f.minValue ? Number(f.minValue) : null,
        maxValue: f.maxValue ? Number(f.maxValue) : null,
      })),
    },
    values: profile.values.map((v) => ({
      ...v,
      valueNumber: v.valueNumber ? Number(v.valueNumber) : null,
    })),
  };
}

/**
 * Create a new measurement profile with values.
 */
export async function createMeasurementProfile(
  userId: string,
  data: CreateMeasurementProfileInput
) {
  // Verify template exists and is active
  const template = await prisma.measurementTemplate.findUnique({
    where: { id: data.templateId },
    include: {
      fields: { where: { isActive: true } },
    },
  });

  if (!template || !template.isActive || template.deletedAt) {
    throw new AppError(
      "Measurement template not found or inactive",
      "VALIDATION_ERROR",
      400
    );
  }

  // Verify all required fields are present
  const requiredKeys = template.fields
    .filter((f) => f.isRequired)
    .map((f) => f.fieldKey);
  const submittedKeys = data.values.map((v) => v.fieldKey);
  const missingKeys = requiredKeys.filter((k) => !submittedKeys.includes(k));
  if (missingKeys.length > 0) {
    throw new AppError(
      `Missing required measurement fields: ${missingKeys.join(", ")}`,
      "VALIDATION_ERROR",
      400,
      { missingKeys }
    );
  }

  // Build a lookup for field labels and units from template
  const fieldLookup = new Map(
    template.fields.map((f) => [f.fieldKey, { label: f.fieldLabel, unit: f.unit }])
  );

  return prisma.$transaction(async (tx) => {
    // If isDefault, unset other defaults for same user + template
    if (data.isDefault) {
      await tx.userMeasurementProfile.updateMany({
        where: { userId, templateId: data.templateId, isDefault: true },
        data: { isDefault: false },
      });
    }

    // Create profile
    const profile = await tx.userMeasurementProfile.create({
      data: {
        userId,
        templateId: data.templateId,
        profileName: data.profileName,
        isDefault: data.isDefault ?? false,
        values: {
          create: data.values.map((v) => {
            const fieldMeta = fieldLookup.get(v.fieldKey);
            return {
              fieldKey: v.fieldKey,
              fieldLabel: fieldMeta?.label ?? v.fieldKey,
              valueNumber: v.valueNumber,
              valueText: v.valueText ?? null,
              unit: v.unit ?? fieldMeta?.unit ?? null,
            };
          }),
        },
      },
      include: {
        template: { select: { id: true, name: true, slug: true, unit: true } },
        values: { orderBy: { fieldKey: "asc" } },
      },
    });

    return {
      ...profile,
      values: profile.values.map((v) => ({
        ...v,
        valueNumber: v.valueNumber ? Number(v.valueNumber) : null,
      })),
    };
  });
}

/**
 * Update an existing measurement profile.
 */
export async function updateMeasurementProfile(
  userId: string,
  profileId: string,
  data: UpdateMeasurementProfileInput
) {
  const existing = await prisma.userMeasurementProfile.findFirst({
    where: { id: profileId, userId, status: "active" },
    include: { template: { include: { fields: { where: { isActive: true } } } } },
  });

  if (!existing) {
    throw new AppError("Measurement profile not found", "NOT_FOUND", 404);
  }

  const fieldLookup = new Map(
    existing.template.fields.map((f) => [
      f.fieldKey,
      { label: f.fieldLabel, unit: f.unit },
    ])
  );

  return prisma.$transaction(async (tx) => {
    if (data.isDefault) {
      await tx.userMeasurementProfile.updateMany({
        where: {
          userId,
          templateId: existing.templateId,
          isDefault: true,
          id: { not: profileId },
        },
        data: { isDefault: false },
      });
    }

    // Update profile fields
    await tx.userMeasurementProfile.update({
      where: { id: profileId },
      data: {
        profileName: data.profileName,
        isDefault: data.isDefault,
      },
    });

    // If values provided, replace them
    if (data.values && data.values.length > 0) {
      await tx.userMeasurementProfileValue.deleteMany({
        where: { profileId },
      });
      await tx.userMeasurementProfileValue.createMany({
        data: data.values.map((v) => {
          const fieldMeta = fieldLookup.get(v.fieldKey);
          return {
            profileId,
            fieldKey: v.fieldKey,
            fieldLabel: fieldMeta?.label ?? v.fieldKey,
            valueNumber: v.valueNumber,
            valueText: v.valueText ?? null,
            unit: v.unit ?? fieldMeta?.unit ?? null,
          };
        }),
      });
    }

    // Re-fetch
    const updated = await tx.userMeasurementProfile.findUnique({
      where: { id: profileId },
      include: {
        template: { select: { id: true, name: true, slug: true, unit: true } },
        values: { orderBy: { fieldKey: "asc" } },
      },
    });

    return {
      ...updated!,
      values: updated!.values.map((v) => ({
        ...v,
        valueNumber: v.valueNumber ? Number(v.valueNumber) : null,
      })),
    };
  });
}

/**
 * Soft-archive a measurement profile.
 */
export async function archiveMeasurementProfile(
  userId: string,
  profileId: string
) {
  const profile = await prisma.userMeasurementProfile.findFirst({
    where: { id: profileId, userId, status: "active" },
  });

  if (!profile) {
    throw new AppError("Measurement profile not found", "NOT_FOUND", 404);
  }

  await prisma.userMeasurementProfile.update({
    where: { id: profileId },
    data: {
      status: "archived",
      archivedAt: new Date(),
      isDefault: false,
    },
  });

  return { id: profileId, archived: true };
}
