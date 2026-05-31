import { config } from "dotenv";
import { resolve } from "path";

// Load environment variables from .env.local and .env
config({ path: resolve(__dirname, "../.env.local") });
config({ path: resolve(__dirname, "../.env") });

import { PrismaClient, PricingType, DeliveryRuleType } from "../src/generated/prisma";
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
    await prisma.role.upsert({
      where: { slug: r.slug },
      update: {},
      create: r,
    });
  }
  console.log("✓ Upserted roles.");

  // ==========================================
  // 1. CATEGORIES
  // ==========================================
  const suitsCat = await prisma.category.upsert({
    where: { slug: "suits" },
    update: { name: "Suits & Blazers", sortOrder: 1, isActive: true },
    create: {
      name: "Suits & Blazers",
      slug: "suits",
      description: "Premium custom-tailored suits, blazers, and tuxedos for every occasion.",
      sortOrder: 1,
      isActive: true,
    },
  });

  const kurtiCat = await prisma.category.upsert({
    where: { slug: "kurti-kurta" },
    update: { name: "Kurti & Kurta", sortOrder: 2, isActive: true },
    create: {
      name: "Kurti & Kurta",
      slug: "kurti-kurta",
      description: "Traditional Indian wear, kurtas, and kurtis tailored to perfection.",
      sortOrder: 2,
      isActive: true,
    },
  });

  const blouseCat = await prisma.category.upsert({
    where: { slug: "saree-blouse" },
    update: { name: "Saree Blouse", sortOrder: 3, isActive: true },
    create: {
      name: "Saree Blouse",
      slug: "saree-blouse",
      description: "Custom fitted blouses for the perfect saree drape.",
      sortOrder: 3,
      isActive: true,
    },
  });

  const shirtsCat = await prisma.category.upsert({
    where: { slug: "shirts-trousers" },
    update: { name: "Shirts & Trousers", sortOrder: 4, isActive: true },
    create: {
      name: "Shirts & Trousers",
      slug: "shirts-trousers",
      description: "Bespoke custom-fit dress shirts and tailored formal pants.",
      sortOrder: 4,
      isActive: true,
    },
  });
  console.log("✓ Upserted 4 categories.");

  // ==========================================
  // 2. MEASUREMENT TEMPLATES, FIELDS, AND PRESETS
  // ==========================================
  const templates = [
    { slug: "suit-template", name: "Men's Suit Template", categoryId: suitsCat.id, desc: "Standard measurements for custom-tailored suits and blazers." },
    { slug: "kurta-template", name: "Kurta/Kurti Template", categoryId: kurtiCat.id, desc: "Standard measurements for custom-tailored kurtas, kurtis, and tunics." },
    { slug: "blouse-template", name: "Saree Blouse Template", categoryId: blouseCat.id, desc: "Standard measurements for custom-tailored saree blouses." },
    { slug: "shirt-template", name: "Bespoke Shirt & Pants Template", categoryId: shirtsCat.id, desc: "Standard measurements for custom-tailored dress shirts and trousers." },
  ];

  const dbTemplates: Record<string, any> = {};

  for (const t of templates) {
    dbTemplates[t.slug] = await prisma.measurementTemplate.upsert({
      where: { slug: t.slug },
      update: { name: t.name, description: t.desc, categoryId: t.categoryId, isActive: true },
      create: {
        name: t.name,
        slug: t.slug,
        description: t.desc,
        categoryId: t.categoryId,
        unit: "inch",
        isActive: true,
      },
    });
  }

  // Seeding fields helper
  const commonFields = [
    { fieldKey: "chest", fieldLabel: "Chest", fieldType: "number", sortOrder: 1, helpText: "Measure around the fullest part of your chest." },
    { fieldKey: "waist", fieldLabel: "Waist", fieldType: "number", sortOrder: 2, helpText: "Measure around your natural waistline." },
    { fieldKey: "hips", fieldLabel: "Hips", fieldType: "number", sortOrder: 3, helpText: "Measure around the fullest part of your hips." },
    { fieldKey: "shoulder", fieldLabel: "Shoulder Width", fieldType: "number", sortOrder: 4, helpText: "Measure from shoulder point to shoulder point." },
    { fieldKey: "sleeve_length", fieldLabel: "Sleeve Length", fieldType: "number", sortOrder: 5, helpText: "Measure from shoulder seam to wrist." },
    { fieldKey: "garment_length", fieldLabel: "Garment Length", fieldType: "number", sortOrder: 6, helpText: "Measure from collar seam to bottom hem." },
  ];

  const seedTemplateFields = async (templateId: string, fields: any[]) => {
    for (const f of fields) {
      await prisma.measurementTemplateField.upsert({
        where: { templateId_fieldKey: { templateId, fieldKey: f.fieldKey } },
        update: { fieldLabel: f.fieldLabel, fieldType: f.fieldType, unit: "inch", isRequired: true, helpText: f.helpText, sortOrder: f.sortOrder },
        create: { templateId, fieldKey: f.fieldKey, fieldLabel: f.fieldLabel, fieldType: f.fieldType, unit: "inch", isRequired: true, helpText: f.helpText, sortOrder: f.sortOrder },
      });
    }
  };

  const seedTemplatePresets = async (templateId: string, presets: any[]) => {
    for (const p of presets) {
      await prisma.measurementPreset.upsert({
        where: { templateId_presetCode: { templateId, presetCode: p.presetCode } },
        update: { presetName: p.presetName, valuesJson: p.valuesJson },
        create: { templateId, presetName: p.presetName, presetCode: p.presetCode, valuesJson: p.valuesJson },
      });
    }
  };

  for (const slug in dbTemplates) {
    const tId = dbTemplates[slug].id;
    await seedTemplateFields(tId, commonFields);

    if (slug === "suit-template") {
      await seedTemplatePresets(tId, [
        { presetName: "Medium (M)", presetCode: "M", valuesJson: { chest: 40, waist: 34, hips: 40, shoulder: 18, sleeve_length: 25, garment_length: 30 } },
        { presetName: "Large (L)", presetCode: "L", valuesJson: { chest: 42, waist: 36, hips: 42, shoulder: 19, sleeve_length: 25.5, garment_length: 30.5 } },
        { presetName: "Extra Large (XL)", presetCode: "XL", valuesJson: { chest: 44, waist: 38, hips: 44, shoulder: 20, sleeve_length: 26, garment_length: 31 } },
      ]);
    } else if (slug === "kurta-template") {
      await seedTemplatePresets(tId, [
        { presetName: "Medium (M)", presetCode: "M", valuesJson: { chest: 38, waist: 34, hips: 40, shoulder: 15, sleeve_length: 17, garment_length: 42 } },
        { presetName: "Large (L)", presetCode: "L", valuesJson: { chest: 40, waist: 36, hips: 42, shoulder: 16, sleeve_length: 18, garment_length: 43 } },
        { presetName: "Extra Large (XL)", presetCode: "XL", valuesJson: { chest: 42, waist: 38, hips: 44, shoulder: 17, sleeve_length: 19, garment_length: 44 } },
      ]);
    } else if (slug === "blouse-template") {
      await seedTemplatePresets(tId, [
        { presetName: "Medium (M)", presetCode: "M", valuesJson: { chest: 36, waist: 30, hips: 36, shoulder: 14, sleeve_length: 10, garment_length: 14 } },
        { presetName: "Large (L)", presetCode: "L", valuesJson: { chest: 38, waist: 32, hips: 38, shoulder: 14.5, sleeve_length: 10.5, garment_length: 14.5 } },
        { presetName: "Extra Large (XL)", presetCode: "XL", valuesJson: { chest: 40, waist: 34, hips: 40, shoulder: 15, sleeve_length: 11, garment_length: 15 } },
      ]);
    } else if (slug === "shirt-template") {
      await seedTemplatePresets(tId, [
        { presetName: "Medium (M)", presetCode: "M", valuesJson: { chest: 39, waist: 32, hips: 39, shoulder: 17.5, sleeve_length: 24, garment_length: 29.5 } },
        { presetName: "Large (L)", presetCode: "L", valuesJson: { chest: 41, waist: 34, hips: 41, shoulder: 18.5, sleeve_length: 24.5, garment_length: 30 } },
        { presetName: "Extra Large (XL)", presetCode: "XL", valuesJson: { chest: 43, waist: 36, hips: 43, shoulder: 19.5, sleeve_length: 25, garment_length: 30.5 } },
      ]);
    }
  }
  console.log("✓ Upserted measurement templates, fields, and presets.");

  // ==========================================
  // 3. PRODUCTS, IMAGES & VARIANTS
  // ==========================================
  const productsToSeed = [
    // --- Category: Suits & Blazers ---
    {
      name: "Elegant Three-Piece Suit",
      slug: "elegant-three-piece-suit",
      categoryId: suitsCat.id,
      templateId: dbTemplates["suit-template"].id,
      shortDescription: "A refined three-piece suit crafted from premium Italian wool blend. Perfect for weddings, business, and formal events.",
      description: "Our signature three-piece suit is hand-cut and tailored from a luxurious Italian wool blend fabric. Features include a half-canvas construction, working surgeon's cuffs, pick-stitched lapels, and a fully lined interior with Bemberg silk.\n\nIncludes:\n• Single-breasted jacket with peak lapels\n• Matching waistcoat\n• Flat-front trousers with side adjusters\n\nAll measurements taken to ensure a flawless fit. Free alterations within 30 days of delivery.",
      pricingType: PricingType.fixed,
      basePrice: 12999,
      minPrice: null,
      maxPrice: null,
      deliveryRuleType: DeliveryRuleType.range_days,
      deliveryDaysMin: 10,
      deliveryDaysMax: 14,
      isFeatured: true,
      sortOrder: 1,
      imageUrl: "https://images.unsplash.com/photo-1594938298603-c8148c4dae35?auto=format&fit=crop&w=800&q=80",
      variants: [
        { name: "Midnight Navy", colorName: "Navy", colorHex: "#1B2A4A", sku: "SUIT-NAVY-001" },
        { name: "Charcoal Grey", colorName: "Charcoal", colorHex: "#36454F", sku: "SUIT-CHAR-001" },
        { name: "Classic Black", colorName: "Black", colorHex: "#1A1A1A", sku: "SUIT-BLK-001" },
      ],
    },
    {
      name: "Double-Breasted Royal Tuxedo",
      slug: "double-breasted-royal-tuxedo",
      categoryId: suitsCat.id,
      templateId: dbTemplates["suit-template"].id,
      shortDescription: "Luxurious velvet-lapelled double-breasted tuxedo. The ultimate choice for black-tie elegance.",
      description: "Step into royal confidence. This tuxedo is made from super 140s pure merino wool, featuring contrast silk satin shawl lapels and a 6-button double-breasted closure. Flat front trousers come complete with a satin side braid stripe.\n\nDetails:\n• Shawl lapel in silk satin overlay\n• Double-breasted 6-button matrix\n• Fully canvassed, soft shoulder padding\n• Finished with real horn buttons.",
      pricingType: PricingType.fixed,
      basePrice: 16999,
      minPrice: null,
      maxPrice: null,
      deliveryRuleType: DeliveryRuleType.range_days,
      deliveryDaysMin: 12,
      deliveryDaysMax: 16,
      isFeatured: true,
      sortOrder: 2,
      imageUrl: "https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&w=800&q=80",
      variants: [
        { name: "Imperial Midnight", colorName: "Midnight Blue", colorHex: "#0D1821", sku: "TUX-MID-001" },
        { name: "Obsidian Black", colorName: "Black", colorHex: "#000000", sku: "TUX-BLK-001" },
      ],
    },
    {
      name: "Classic Tweed Blazer",
      slug: "classic-tweed-blazer",
      categoryId: suitsCat.id,
      templateId: dbTemplates["suit-template"].id,
      shortDescription: "A rustic, heavy-weave winter tweed sport coat. Features patch pockets and genuine leather buttons.",
      description: "Made from authentic Scottish Harris Tweed wool. A rugged yet refined layering option that features suede elbow patches, three-roll-two button closure, and a half-lined casual structure. Excellent for styling with denim or custom chinos.",
      pricingType: PricingType.fixed,
      basePrice: 7999,
      minPrice: null,
      maxPrice: null,
      deliveryRuleType: DeliveryRuleType.fixed_days,
      deliveryDaysMin: 8,
      deliveryDaysMax: 11,
      isFeatured: false,
      sortOrder: 3,
      imageUrl: "https://images.unsplash.com/photo-1593032465175-481ac7f401a0?auto=format&fit=crop&w=800&q=80",
      variants: [
        { name: "Forest Green", colorName: "Forest", colorHex: "#2C402E", sku: "BLZ-GRN-001" },
        { name: "Chestnut Brown", colorName: "Brown", colorHex: "#5E3E29", sku: "BLZ-BRN-001" },
      ],
    },
    // --- Category: Kurti & Kurta ---
    {
      name: "Anarkali Designer Kurti",
      slug: "anarkali-designer-kurti",
      categoryId: kurtiCat.id,
      templateId: dbTemplates["kurta-template"].id,
      shortDescription: "A stunning floor-length Anarkali kurti with intricate zari embroidery. Perfect for festivals and celebrations.",
      description: "This exquisite Anarkali kurti features hand-done zari embroidery on premium cotton silk fabric. The flared silhouette creates a graceful drape, while the boat neckline adds a modern touch to this traditional design.\n\nDetails:\n• Floor-length Anarkali cut\n• Boat neckline with zari border\n• 3/4 sleeves with embroidered cuffs\n• Matching churidar and dupatta included\n\nCustom-stitched to your measurements for the perfect fit.",
      pricingType: PricingType.range,
      minPrice: 1200,
      maxPrice: 3500,
      deliveryRuleType: DeliveryRuleType.range_days,
      deliveryDaysMin: 5,
      deliveryDaysMax: 7,
      isFeatured: true,
      sortOrder: 4,
      imageUrl: "https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=800&q=80",
      variants: [
        { name: "Royal Pink", colorName: "Pink", colorHex: "#E8849A", sku: "KURT-PNK-001" },
        { name: "Emerald Green", colorName: "Emerald", colorHex: "#2E7D57", sku: "KURT-GRN-001" },
        { name: "Marigold Yellow", colorName: "Marigold", colorHex: "#E8A832", sku: "KURT-YLW-001" },
        { name: "Deep Maroon", colorName: "Maroon", colorHex: "#6B1D2A", sku: "KURT-MRN-001" },
      ],
    },
    {
      name: "Handloom Cotton Men's Kurta",
      slug: "handloom-cotton-mens-kurta",
      categoryId: kurtiCat.id,
      templateId: dbTemplates["kurta-template"].id,
      shortDescription: "Crisp handspun khadi cotton kurta with side pockets. Breathable, textured, and perfect for daily wear.",
      description: "Woven in rural cooperatives, this pure handloom cotton kurta celebrates natural fibers. Designed with a Mandarin band collar, dynamic wooden button placket, and dual side slits for maximum comfort and style.",
      pricingType: PricingType.fixed,
      basePrice: 1890,
      minPrice: null,
      maxPrice: null,
      deliveryRuleType: DeliveryRuleType.fixed_days,
      deliveryDaysMin: 4,
      deliveryDaysMax: 6,
      isFeatured: false,
      sortOrder: 5,
      imageUrl: "https://images.unsplash.com/photo-1621184455862-c163dfb30e0f?auto=format&fit=crop&w=800&q=80",
      variants: [
        { name: "Ivory White", colorName: "Ivory", colorHex: "#F2EFE9", sku: "KRT-WHT-001" },
        { name: "Indigo Blue", colorName: "Indigo", colorHex: "#2B4C7E", sku: "KRT-IND-001" },
      ],
    },
    {
      name: "Banarasi Silk Kurta Set",
      slug: "banarasi-silk-kurta-set",
      categoryId: kurtiCat.id,
      templateId: dbTemplates["kurta-template"].id,
      shortDescription: "Luxurious Banarasi silk blend wedding kurta with premium jacquard weave detailing.",
      description: "A ceremonial classic. This heavy Banarasi silk blend fabric comes patterned with miniature golden bootis (floral motifs). It features full lining, a heavy golden collar trim, and comes packaged with a complementary matching churidar pyjama.",
      pricingType: PricingType.fixed,
      basePrice: 4200,
      minPrice: null,
      maxPrice: null,
      deliveryRuleType: DeliveryRuleType.range_days,
      deliveryDaysMin: 7,
      deliveryDaysMax: 10,
      isFeatured: true,
      sortOrder: 6,
      imageUrl: "https://images.unsplash.com/photo-1617627143750-d86bc21e42bb?auto=format&fit=crop&w=800&q=80",
      variants: [
        { name: "Ruby Red", colorName: "Ruby", colorHex: "#8B0000", sku: "KRT-RED-001" },
        { name: "Sunset Gold", colorName: "Gold", colorHex: "#DAA520", sku: "KRT-GLD-001" },
      ],
    },
    // --- Category: Saree Blouse ---
    {
      name: "Custom Silk Blouse",
      slug: "custom-silk-blouse",
      categoryId: blouseCat.id,
      templateId: dbTemplates["blouse-template"].id,
      shortDescription: "A luxuriously crafted silk saree blouse with customizable neckline, sleeve length, and back design.",
      description: "Our custom silk blouse is tailored from pure Kanchipuram silk, ensuring a rich texture and lasting quality. Choose from over 15 neckline options and 8 back designs to create your perfect blouse.\n\nFeatures:\n• Pure Kanchipuram silk fabric\n• Customizable neckline (boat, round, V, sweetheart, and more)\n• Choice of sleeve length\n• Padded or unpadded options\n• Piping and lace border options\n\nPerfect pairing for your special occasion saree.",
      pricingType: PricingType.fixed,
      basePrice: 850,
      minPrice: null,
      maxPrice: null,
      deliveryRuleType: DeliveryRuleType.fixed_days,
      deliveryDaysMin: 3,
      deliveryDaysMax: 5,
      isFeatured: false,
      sortOrder: 7,
      imageUrl: "https://images.unsplash.com/photo-1610030469668-93535c17b6b3?auto=format&fit=crop&w=800&q=80",
      variants: [
        { name: "Gold Tissue", colorName: "Gold", colorHex: "#C9A96E", sku: "BLS-GLD-001" },
        { name: "Red Silk", colorName: "Red", colorHex: "#B22234", sku: "BLS-RED-001" },
      ],
    },
    {
      name: "Bridal Velvet Embroidered Blouse",
      slug: "bridal-velvet-embroidered-blouse",
      categoryId: blouseCat.id,
      templateId: dbTemplates["blouse-template"].id,
      shortDescription: "Heavy micro-velvet bridal blouse featuring handworked zardosi, sequins, and stone borders.",
      description: "Stitch the centerpiece of your wedding ensemble. Our master craftsmen spend 24 hours hand-weaving metallic thread, pearls, and cut-danas onto high-grade heavy micro-velvet. Features dori tie-ups at the back with custom beaded tassels.",
      pricingType: PricingType.fixed,
      basePrice: 3800,
      minPrice: null,
      maxPrice: null,
      deliveryRuleType: DeliveryRuleType.range_days,
      deliveryDaysMin: 8,
      deliveryDaysMax: 12,
      isFeatured: true,
      sortOrder: 8,
      imageUrl: "https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?auto=format&fit=crop&w=800&q=80",
      variants: [
        { name: "Royal Maroon", colorName: "Maroon", colorHex: "#5C0612", sku: "BLS-MRN-001" },
        { name: "Midnight Black Gold", colorName: "Black", colorHex: "#111111", sku: "BLS-BLK-001" },
      ],
    },
    // --- Category: Shirts & Trousers ---
    {
      name: "Bespoke Royal Oxford Shirt",
      slug: "bespoke-royal-oxford-shirt",
      categoryId: shirtsCat.id,
      templateId: dbTemplates["shirt-template"].id,
      shortDescription: "Bespoke formal dress shirt tailored in high-thread-count Egyptian cotton Giza weave.",
      description: "A sharp wardrobe foundation. Woven in a premium Royal Oxford pattern, this shirt features customized collar options (spread, button-down, or cutaway), custom cuff shapes, and a clean French placket. Hand-stitched with 22 stitches per inch.",
      pricingType: PricingType.fixed,
      basePrice: 1999,
      minPrice: null,
      maxPrice: null,
      deliveryRuleType: DeliveryRuleType.fixed_days,
      deliveryDaysMin: 4,
      deliveryDaysMax: 6,
      isFeatured: true,
      sortOrder: 9,
      imageUrl: "https://images.unsplash.com/photo-1620012253295-c05518e993be?auto=format&fit=crop&w=800&q=80",
      variants: [
        { name: "Powder Blue", colorName: "Blue", colorHex: "#D4E6F1", sku: "SHT-BLU-001" },
        { name: "Crisp White", colorName: "White", colorHex: "#FFFFFF", sku: "SHT-WHT-001" },
      ],
    },
    {
      name: "Tailored Chino Trousers",
      slug: "tailored-chino-trousers",
      categoryId: shirtsCat.id,
      templateId: dbTemplates["shirt-template"].id,
      shortDescription: "Custom fitted smart-casual chinos tailored from mid-weight stretch cotton twill.",
      description: "Chinos that fit like trousers. Tailored from a premium 98% cotton, 2% elastane blend for flexible movement. Features a tailored split-waistband, clean welt back pockets, and YKK zipper closures. Stitched exactly to your leg contour.",
      pricingType: PricingType.fixed,
      basePrice: 2699,
      minPrice: null,
      maxPrice: null,
      deliveryRuleType: DeliveryRuleType.fixed_days,
      deliveryDaysMin: 5,
      deliveryDaysMax: 7,
      isFeatured: false,
      sortOrder: 10,
      imageUrl: "https://images.unsplash.com/photo-1624378439575-d8705ad7ae80?auto=format&fit=crop&w=800&q=80",
      variants: [
        { name: "Desert Khaki", colorName: "Khaki", colorHex: "#C3B091", sku: "TR-KHK-001" },
        { name: "Classic Navy", colorName: "Navy", colorHex: "#1F2937", sku: "TR-NVY-001" },
      ],
    },
  ];

  for (const p of productsToSeed) {
    const product = await prisma.product.upsert({
      where: { slug: p.slug },
      update: {
        categoryId: p.categoryId,
        templateId: p.templateId,
        name: p.name,
        shortDescription: p.shortDescription,
        description: p.description,
        pricingType: p.pricingType,
        basePrice: p.basePrice,
        minPrice: p.minPrice,
        maxPrice: p.maxPrice,
        deliveryDaysMin: p.deliveryDaysMin,
        deliveryDaysMax: p.deliveryDaysMax,
        isFeatured: p.isFeatured,
        sortOrder: p.sortOrder,
        status: "active",
      },
      create: {
        categoryId: p.categoryId,
        templateId: p.templateId,
        name: p.name,
        slug: p.slug,
        shortDescription: p.shortDescription,
        description: p.description,
        pricingType: p.pricingType,
        basePrice: p.basePrice,
        minPrice: p.minPrice,
        maxPrice: p.maxPrice,
        deliveryDaysMin: p.deliveryDaysMin,
        deliveryDaysMax: p.deliveryDaysMax,
        isFeatured: p.isFeatured,
        sortOrder: p.sortOrder,
        status: "active",
        publishedAt: new Date(),
      },
    });

    console.log(`✓ Product: ${product.name} (${product.slug})`);

    // Clean and seed image
    await prisma.productImage.deleteMany({ where: { productId: product.id } });
    await prisma.productImage.create({
      data: {
        productId: product.id,
        url: p.imageUrl,
        altText: `${p.name} Default Image`,
        sortOrder: 1,
      },
    });

    // Seed variants
    for (const v of p.variants) {
      await prisma.productVariant.upsert({
        where: { sku: v.sku },
        update: {
          productId: product.id,
          name: v.name,
          colorName: v.colorName,
          colorHex: v.colorHex,
          extraPrice: 0,
          status: "active",
        },
        create: {
          productId: product.id,
          name: v.name,
          sku: v.sku,
          colorName: v.colorName,
          colorHex: v.colorHex,
          extraPrice: 0,
          status: "active",
        },
      });
    }
  }

  console.log("\n✅ Database seeding complete!");
  console.log("   Categories: 4");
  console.log("   Products: 10");
  console.log("   All items have images loaded in the DB.");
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
