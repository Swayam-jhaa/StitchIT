import "server-only";

import { prisma } from "./db";
import {
  listCategoriesQuerySchema,
  listProductsQuerySchema,
  type ListCategoriesQuery,
  type ListProductsQuery,
} from "@/lib/validations/api";
import { Prisma } from "@/generated/prisma";

// ==========================================
// CATEGORY QUERIES
// ==========================================

export async function getActiveCategories(params?: Partial<ListCategoriesQuery>) {
  const parsed = listCategoriesQuerySchema.parse({
    activeOnly: params?.activeOnly ?? true,
    parentId: params?.parentId,
  });

  const where: Prisma.CategoryWhereInput = {
    deletedAt: null,
  };

  if (parsed.activeOnly) {
    where.isActive = true;
  }

  if (parsed.parentId) {
    where.parentId = parsed.parentId;
  }

  return prisma.category.findMany({
    where,
    select: {
      id: true,
      name: true,
      slug: true,
      parentId: true,
      description: true,
      sortOrder: true,
    },
    orderBy: { sortOrder: "asc" },
  });
}

// ==========================================
// PRODUCT LISTING QUERY
// ==========================================

export type ProductListItem = {
  id: string;
  name: string;
  slug: string;
  pricingType: string;
  basePrice: number | null;
  minPrice: number | null;
  maxPrice: number | null;
  deliveryDaysMin: number | null;
  deliveryDaysMax: number | null;
  isFeatured: boolean;
  categoryName: string | null;
  firstImageUrl: string | null;
  firstImageAlt: string | null;
  variantCount: number;
};

export async function getProductListing(params?: Partial<ListProductsQuery>) {
  const parsed = listProductsQuerySchema.parse({
    categoryId: params?.categoryId,
    search: params?.search,
    featured: params?.featured,
    status: params?.status ?? "active",
    page: params?.page ?? 1,
    limit: params?.limit ?? 20,
    sortBy: params?.sortBy ?? "createdAt",
    sortOrder: params?.sortOrder ?? "desc",
  });

  const page = parsed.page ?? 1;
  const limit = parsed.limit ?? 20;
  const skip = (page - 1) * limit;

  const where: Prisma.ProductWhereInput = {
    status: "active",
    deletedAt: null,
  };

  if (parsed.categoryId) {
    where.categoryId = parsed.categoryId;
  }

  if (parsed.search) {
    where.OR = [
      { name: { contains: parsed.search, mode: "insensitive" } },
      { shortDescription: { contains: parsed.search, mode: "insensitive" } },
    ];
  }

  if (parsed.featured !== undefined) {
    where.isFeatured = parsed.featured;
  }

  // Build orderBy
  let orderBy: Prisma.ProductOrderByWithRelationInput;
  switch (parsed.sortBy) {
    case "price":
      orderBy = { basePrice: parsed.sortOrder ?? "asc" };
      break;
    case "popular":
      orderBy = { sortOrder: "asc" };
      break;
    default:
      orderBy = { createdAt: parsed.sortOrder ?? "desc" };
  }

  const [products, total] = await Promise.all([
    prisma.product.findMany({
      where,
      skip,
      take: limit,
      orderBy,
      select: {
        id: true,
        name: true,
        slug: true,
        pricingType: true,
        basePrice: true,
        minPrice: true,
        maxPrice: true,
        deliveryDaysMin: true,
        deliveryDaysMax: true,
        isFeatured: true,
        category: {
          select: { name: true },
        },
        images: {
          take: 1,
          orderBy: { sortOrder: "asc" },
          select: { url: true, altText: true },
        },
        _count: {
          select: {
            variants: {
              where: { status: "active" },
            },
          },
        },
      },
    }),
    prisma.product.count({ where }),
  ]);

  const items: ProductListItem[] = products.map((p) => ({
    id: p.id,
    name: p.name,
    slug: p.slug,
    pricingType: p.pricingType,
    basePrice: p.basePrice ? Number(p.basePrice) : null,
    minPrice: p.minPrice ? Number(p.minPrice) : null,
    maxPrice: p.maxPrice ? Number(p.maxPrice) : null,
    deliveryDaysMin: p.deliveryDaysMin,
    deliveryDaysMax: p.deliveryDaysMax,
    isFeatured: p.isFeatured,
    categoryName: p.category?.name ?? null,
    firstImageUrl: p.images[0]?.url ?? null,
    firstImageAlt: p.images[0]?.altText ?? null,
    variantCount: p._count.variants,
  }));

  return {
    items,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

// ==========================================
// PRODUCT DETAIL QUERY
// ==========================================

export async function getProductBySlug(slug: string) {
  const product = await prisma.product.findFirst({
    where: {
      slug,
      status: "active",
      deletedAt: null,
    },
    select: {
      id: true,
      name: true,
      slug: true,
      shortDescription: true,
      description: true,
      pricingType: true,
      basePrice: true,
      minPrice: true,
      maxPrice: true,
      deliveryRuleType: true,
      deliveryDaysMin: true,
      deliveryDaysMax: true,
      budgetMin: true,
      budgetMax: true,
      isFeatured: true,
      category: {
        select: { id: true, name: true, slug: true },
      },
      images: {
        orderBy: { sortOrder: "asc" },
        select: {
          id: true,
          url: true,
          altText: true,
          sortOrder: true,
          variantId: true,
        },
      },
      variants: {
        where: { status: "active" },
        orderBy: { sortOrder: "asc" },
        select: {
          id: true,
          name: true,
          sku: true,
          colorName: true,
          colorHex: true,
          extraPrice: true,
          imageUrl: true,
          sortOrder: true,
          images: {
            orderBy: { sortOrder: "asc" },
            select: { id: true, url: true, altText: true },
          },
        },
      },
      template: {
        select: {
          id: true,
          name: true,
          slug: true,
          unit: true,
        },
      },
    },
  });

  if (!product) return null;

  return {
    ...product,
    basePrice: product.basePrice ? Number(product.basePrice) : null,
    minPrice: product.minPrice ? Number(product.minPrice) : null,
    maxPrice: product.maxPrice ? Number(product.maxPrice) : null,
    budgetMin: product.budgetMin ? Number(product.budgetMin) : null,
    budgetMax: product.budgetMax ? Number(product.budgetMax) : null,
    variants: product.variants.map((v) => ({
      ...v,
      extraPrice: Number(v.extraPrice),
    })),
  };
}
