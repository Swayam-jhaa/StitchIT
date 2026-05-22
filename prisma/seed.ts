import { config } from "dotenv";
import { resolve } from "path";

// Load .env — Next.js does this automatically but we're running standalone
config({ path: resolve(__dirname, "../.env.local") });
config({ path: resolve(__dirname, "../.env") });

import { PrismaClient } from "../src/generated/prisma";
import { PrismaPg } from "@prisma/adapter-pg";
import pg from "pg";

const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
  connectionTimeoutMillis: 10000,
});

const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log("🌱 Seeding StitchIT database...\n");

  // ==========================================
  // 0. ROLES
  // ==========================================

  const roles = [
    { slug: "customer", name: "Customer", description: "Standard storefront customer" },
    { slug: "super_admin", name: "Super Admin", description: "Platform administrator" },
    { slug: "finance", name: "Finance Manager", description: "Financial operator" },
    { slug: "content_editor", name: "Content Editor", description: "Catalog and banner editor" },
  ];

  for (const r of roles) {
    const role = await prisma.role.upsert({
      where: { slug: r.slug },
      update: {},
      create: r,
    });
    console.log(`✓ Role: ${role.slug} (${role.id})`);
  }

  // ==========================================
  // 1. CATEGORIES
  // ==========================================

  const suitsCat = await prisma.category.upsert({
    where: { slug: "suits" },
    update: {},
    create: {
      name: "Suits & Blazers",
      slug: "suits",
      description: "Premium custom-tailored suits and blazers for every occasion.",
      sortOrder: 1,
      isActive: true,
    },
  });
  console.log(`✓ Category: ${suitsCat.name} (${suitsCat.id})`);

  const kurtiCat = await prisma.category.upsert({
    where: { slug: "kurti-kurta" },
    update: {},
    create: {
      name: "Kurti & Kurta",
      slug: "kurti-kurta",
      description: "Traditional Indian wear tailored to perfection.",
      sortOrder: 2,
      isActive: true,
    },
  });
  console.log(`✓ Category: ${kurtiCat.name} (${kurtiCat.id})`);

  const blouseCat = await prisma.category.upsert({
    where: { slug: "saree-blouse" },
    update: {},
    create: {
      name: "Saree Blouse",
      slug: "saree-blouse",
      description: "Custom fitted blouses for the perfect drape.",
      sortOrder: 3,
      isActive: true,
    },
  });
  console.log(`✓ Category: ${blouseCat.name} (${blouseCat.id})`);

  // ==========================================
  // 1.5. MEASUREMENT TEMPLATES, FIELDS, AND PRESETS
  // ==========================================

  // --- Suit Template ---
  const suitTemplate = await prisma.measurementTemplate.upsert({
    where: { slug: "suit-template" },
    update: {},
    create: {
      name: "Men's Suit Template",
      slug: "suit-template",
      description: "Standard measurements for custom-tailored suits and blazers.",
      categoryId: suitsCat.id,
      unit: "inch",
      isActive: true,
    },
  });
  console.log(`✓ Template: ${suitTemplate.slug} (${suitTemplate.id})`);

  // --- Kurta Template ---
  const kurtaTemplate = await prisma.measurementTemplate.upsert({
    where: { slug: "kurta-template" },
    update: {},
    create: {
      name: "Kurta/Kurti Template",
      slug: "kurta-template",
      description: "Standard measurements for custom-tailored kurtas, kurtis, and tunics.",
      categoryId: kurtiCat.id,
      unit: "inch",
      isActive: true,
    },
  });
  console.log(`✓ Template: ${kurtaTemplate.slug} (${kurtaTemplate.id})`);

  // --- Blouse Template ---
  const blouseTemplate = await prisma.measurementTemplate.upsert({
    where: { slug: "blouse-template" },
    update: {},
    create: {
      name: "Saree Blouse Template",
      slug: "blouse-template",
      description: "Standard measurements for custom-tailored saree blouses.",
      categoryId: blouseCat.id,
      unit: "inch",
      isActive: true,
    },
  });
  console.log(`✓ Template: ${blouseTemplate.slug} (${blouseTemplate.id})`);

  // Seeding fields helper
  const seedTemplateFields = async (templateId: string, fields: any[]) => {
    for (const f of fields) {
      await prisma.measurementTemplateField.upsert({
        where: { templateId_fieldKey: { templateId, fieldKey: f.fieldKey } },
        update: {
          fieldLabel: f.fieldLabel,
          fieldType: f.fieldType,
          unit: "inch",
          isRequired: true,
          helpText: f.helpText,
          sortOrder: f.sortOrder,
        },
        create: {
          templateId,
          fieldKey: f.fieldKey,
          fieldLabel: f.fieldLabel,
          fieldType: f.fieldType,
          unit: "inch",
          isRequired: true,
          helpText: f.helpText,
          sortOrder: f.sortOrder,
        },
      });
    }
  };

  // Seeding presets helper
  const seedTemplatePresets = async (templateId: string, presets: any[]) => {
    for (const p of presets) {
      await prisma.measurementPreset.upsert({
        where: { templateId_presetCode: { templateId, presetCode: p.presetCode } },
        update: {
          presetName: p.presetName,
          valuesJson: p.valuesJson,
        },
        create: {
          templateId,
          presetName: p.presetName,
          presetCode: p.presetCode,
          valuesJson: p.valuesJson,
        },
      });
    }
  };

  const commonFields = [
    { fieldKey: "chest", fieldLabel: "Chest", fieldType: "number", sortOrder: 1, helpText: "Measure around the fullest part of your chest." },
    { fieldKey: "waist", fieldLabel: "Waist", fieldType: "number", sortOrder: 2, helpText: "Measure around your natural waistline." },
    { fieldKey: "hips", fieldLabel: "Hips", fieldType: "number", sortOrder: 3, helpText: "Measure around the fullest part of your hips." },
    { fieldKey: "shoulder", fieldLabel: "Shoulder Width", fieldType: "number", sortOrder: 4, helpText: "Measure from shoulder point to shoulder point." },
    { fieldKey: "sleeve_length", fieldLabel: "Sleeve Length", fieldType: "number", sortOrder: 5, helpText: "Measure from shoulder seam to wrist." },
    { fieldKey: "garment_length", fieldLabel: "Garment Length", fieldType: "number", sortOrder: 6, helpText: "Measure from collar seam to bottom hem." },
  ];

  // Seed fields for all 3 templates
  await seedTemplateFields(suitTemplate.id, commonFields);
  await seedTemplateFields(kurtaTemplate.id, commonFields);
  await seedTemplateFields(blouseTemplate.id, commonFields);

  // Seed presets
  await seedTemplatePresets(suitTemplate.id, [
    { presetName: "Medium (M)", presetCode: "M", valuesJson: { chest: 40, waist: 34, hips: 40, shoulder: 18, sleeve_length: 25, garment_length: 30 } },
    { presetName: "Large (L)", presetCode: "L", valuesJson: { chest: 42, waist: 36, hips: 42, shoulder: 19, sleeve_length: 25.5, garment_length: 30.5 } },
    { presetName: "Extra Large (XL)", presetCode: "XL", valuesJson: { chest: 44, waist: 38, hips: 44, shoulder: 20, sleeve_length: 26, garment_length: 31 } },
  ]);

  await seedTemplatePresets(kurtaTemplate.id, [
    { presetName: "Medium (M)", presetCode: "M", valuesJson: { chest: 38, waist: 34, hips: 40, shoulder: 15, sleeve_length: 17, garment_length: 42 } },
    { presetName: "Large (L)", presetCode: "L", valuesJson: { chest: 40, waist: 36, hips: 42, shoulder: 16, sleeve_length: 18, garment_length: 43 } },
    { presetName: "Extra Large (XL)", presetCode: "XL", valuesJson: { chest: 42, waist: 38, hips: 44, shoulder: 17, sleeve_length: 19, garment_length: 44 } },
  ]);

  await seedTemplatePresets(blouseTemplate.id, [
    { presetName: "Medium (M)", presetCode: "M", valuesJson: { chest: 36, waist: 30, hips: 36, shoulder: 14, sleeve_length: 10, garment_length: 14 } },
    { presetName: "Large (L)", presetCode: "L", valuesJson: { chest: 38, waist: 32, hips: 38, shoulder: 14.5, sleeve_length: 10.5, garment_length: 14.5 } },
    { presetName: "Extra Large (XL)", presetCode: "XL", valuesJson: { chest: 40, waist: 34, hips: 40, shoulder: 15, sleeve_length: 11, garment_length: 15 } },
  ]);

  console.log(`✓ Seeded fields and presets for all templates`);

  // ==========================================
  // 2. PRODUCTS
  // ==========================================

  // --- Product 1: Elegant Three-Piece Suit ---
  const suit = await prisma.product.upsert({
    where: { slug: "elegant-three-piece-suit" },
    update: {
      templateId: suitTemplate.id,
    },
    create: {
      name: "Elegant Three-Piece Suit",
      slug: "elegant-three-piece-suit",
      categoryId: suitsCat.id,
      templateId: suitTemplate.id,
      shortDescription:
        "A refined three-piece suit crafted from premium Italian wool blend. Perfect for weddings, business, and formal events.",
      description:
        "Our signature three-piece suit is hand-cut and tailored from a luxurious Italian wool blend fabric. Features include a half-canvas construction, working surgeon's cuffs, pick-stitched lapels, and a fully lined interior with Bemberg silk.\n\nIncludes:\n• Single-breasted jacket with peak lapels\n• Matching waistcoat\n• Flat-front trousers with side adjusters\n\nAll measurements taken to ensure a flawless fit. Free alterations within 30 days of delivery.",
      status: "active",
      pricingType: "fixed",
      basePrice: 12999,
      deliveryRuleType: "range_days",
      deliveryDaysMin: 10,
      deliveryDaysMax: 14,
      isFeatured: true,
      sortOrder: 1,
      publishedAt: new Date(),
    },
  });
  console.log(`✓ Product: ${suit.name}`);


  // Suit variants
  const suitVariants = [
    { name: "Midnight Navy", colorName: "Navy", colorHex: "#1B2A4A", sku: "SUIT-NAVY-001", sortOrder: 1 },
    { name: "Charcoal Grey", colorName: "Charcoal", colorHex: "#36454F", sku: "SUIT-CHAR-001", sortOrder: 2 },
    { name: "Classic Black", colorName: "Black", colorHex: "#1A1A1A", sku: "SUIT-BLK-001", sortOrder: 3 },
  ];

  for (const v of suitVariants) {
    await prisma.productVariant.upsert({
      where: { sku: v.sku },
      update: {},
      create: {
        productId: suit.id,
        name: v.name,
        sku: v.sku,
        colorName: v.colorName,
        colorHex: v.colorHex,
        extraPrice: 0,
        status: "active",
        sortOrder: v.sortOrder,
      },
    });
  }
  console.log(`  → 3 variants created`);

  // --- Product 2: Anarkali Designer Kurti ---
  const kurti = await prisma.product.upsert({
    where: { slug: "anarkali-designer-kurti" },
    update: {
      templateId: kurtaTemplate.id,
    },
    create: {
      name: "Anarkali Designer Kurti",
      slug: "anarkali-designer-kurti",
      categoryId: kurtiCat.id,
      templateId: kurtaTemplate.id,
      shortDescription:
        "A stunning floor-length Anarkali kurti with intricate zari embroidery. Perfect for festivals and celebrations.",
      description:
        "This exquisite Anarkali kurti features hand-done zari embroidery on premium cotton silk fabric. The flared silhouette creates a graceful drape, while the boat neckline adds a modern touch to this traditional design.\n\nDetails:\n• Floor-length Anarkali cut\n• Boat neckline with zari border\n• 3/4 sleeves with embroidered cuffs\n• Matching churidar and dupatta included\n\nCustom-stitched to your measurements for the perfect fit.",
      status: "active",
      pricingType: "range",
      minPrice: 1200,
      maxPrice: 3500,
      deliveryRuleType: "range_days",
      deliveryDaysMin: 5,
      deliveryDaysMax: 7,
      isFeatured: true,
      sortOrder: 2,
      budgetMin: 1000,
      budgetMax: 4000,
      publishedAt: new Date(),
    },
  });
  console.log(`✓ Product: ${kurti.name}`);

  // Kurti variants
  const kurtiVariants = [
    { name: "Royal Pink", colorName: "Pink", colorHex: "#E8849A", sku: "KURT-PNK-001", sortOrder: 1 },
    { name: "Emerald Green", colorName: "Emerald", colorHex: "#2E7D57", sku: "KURT-GRN-001", sortOrder: 2 },
    { name: "Marigold Yellow", colorName: "Marigold", colorHex: "#E8A832", sku: "KURT-YLW-001", sortOrder: 3 },
    { name: "Deep Maroon", colorName: "Maroon", colorHex: "#6B1D2A", sku: "KURT-MRN-001", sortOrder: 4 },
  ];

  for (const v of kurtiVariants) {
    await prisma.productVariant.upsert({
      where: { sku: v.sku },
      update: {},
      create: {
        productId: kurti.id,
        name: v.name,
        sku: v.sku,
        colorName: v.colorName,
        colorHex: v.colorHex,
        extraPrice: 0,
        status: "active",
        sortOrder: v.sortOrder,
      },
    });
  }
  console.log(`  → 4 variants created`);

  // --- Product 3: Custom Silk Blouse ---
  const blouse = await prisma.product.upsert({
    where: { slug: "custom-silk-blouse" },
    update: {
      templateId: blouseTemplate.id,
    },
    create: {
      name: "Custom Silk Blouse",
      slug: "custom-silk-blouse",
      categoryId: blouseCat.id,
      templateId: blouseTemplate.id,
      shortDescription:
        "A luxuriously crafted silk saree blouse with customizable neckline, sleeve length, and back design.",
      description:
        "Our custom silk blouse is tailored from pure Kanchipuram silk, ensuring a rich texture and lasting quality. Choose from over 15 neckline options and 8 back designs to create your perfect blouse.\n\nFeatures:\n• Pure Kanchipuram silk fabric\n• Customizable neckline (boat, round, V, sweetheart, and more)\n• Choice of sleeve length\n• Padded or unpadded options\n• Piping and lace border options\n\nPerfect pairing for your special occasion saree.",
      status: "active",
      pricingType: "fixed",
      basePrice: 850,
      deliveryRuleType: "fixed_days",
      deliveryDaysMin: 3,
      deliveryDaysMax: 5,
      isFeatured: false,
      sortOrder: 3,
      publishedAt: new Date(),
    },
  });
  console.log(`✓ Product: ${blouse.name}`);

  // Blouse variants
  const blouseVariants = [
    { name: "Gold Tissue", colorName: "Gold", colorHex: "#C9A96E", sku: "BLS-GLD-001", sortOrder: 1 },
    { name: "Red Silk", colorName: "Red", colorHex: "#B22234", sku: "BLS-RED-001", sortOrder: 2 },
  ];

  for (const v of blouseVariants) {
    await prisma.productVariant.upsert({
      where: { sku: v.sku },
      update: {},
      create: {
        productId: blouse.id,
        name: v.name,
        sku: v.sku,
        colorName: v.colorName,
        colorHex: v.colorHex,
        extraPrice: 0,
        status: "active",
        sortOrder: v.sortOrder,
      },
    });
  }
  console.log(`  → 2 variants created`);

  // ==========================================
  // SUMMARY
  // ==========================================
  console.log("\n✅ Seeding complete!");
  console.log(`   Categories: 3`);
  console.log(`   Products: 3`);
  console.log(`   Variants: 9`);
  console.log("\n📌 Products are now visible at /products");
}

main()
  .catch((e) => {
    console.error("❌ Seeding failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
