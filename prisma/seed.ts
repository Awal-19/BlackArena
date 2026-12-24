import { PrismaClient, CategorySlug, ProductSize } from "@prisma/client";

const prisma = new PrismaClient();

interface SeedProduct {
  name: string;
  slug: string;
  description: string;
  category: CategorySlug;
  basePricePesewas: number;
  isFeatured: boolean;
  isNewArrival: boolean;
  images: Array<{
    url: string;
    publicId: string;
    alt: string;
    design: string;
    view: "front" | "back" | "detail";
  }>;
  variants: Array<{
    sku: string;
    size: ProductSize;
    design: string;
    colorHex: string;
    pricePesewas: number;
    stock: number | null;
  }>;
}

const DEFAULT_SIZES: ProductSize[] = ["S", "M", "L", "XL"];

function buildVariants(
  prefix: string,
  colours: Array<{ code: string; design: string; colorHex: string }>,
  pricePesewas: number
): SeedProduct["variants"] {
  const list: SeedProduct["variants"] = [];
  for (const c of colours) {
    for (const size of DEFAULT_SIZES) {
      list.push({
        sku: `BA-${prefix}-${c.code}-${size}`,
        size,
        design: c.design,
        colorHex: c.colorHex,
        pricePesewas,
        stock: null, // Unlimited until owner enters stock numbers
      });
    }
  }
  return list;
}

const SEED_PRODUCTS: SeedProduct[] = [
  {
    name: "Normal Tee",
    slug: "normal-tee",
    description:
      "Signature Black Arena heavyweight tee with front and back graphic detailing. Cut in a structured boxy fit for everyday wear.",
    category: "tees",
    basePricePesewas: 25000, // GH₵250
    isFeatured: true,
    isNewArrival: false,
    images: [
      {
        url: "/products/normal-tee/black-front.jpg",
        publicId: "products/normal-tee/black-front",
        alt: "Normal Tee, black, front",
        design: "Black",
        view: "front",
      },
      {
        url: "/products/normal-tee/white-front.jpg",
        publicId: "products/normal-tee/white-front",
        alt: "Normal Tee, white, front",
        design: "White",
        view: "front",
      },
    ],
    variants: buildVariants(
      "NTEE",
      [
        { code: "BLK", design: "Black", colorHex: "#0A0A0A" },
        { code: "WHT", design: "White", colorHex: "#F0F9FF" },
      ],
      25000
    ),
  },
  {
    name: "Sweatshirt (long sleeve)",
    slug: "sweatshirt",
    description:
      "Heavyweight long-sleeve crewneck sweatshirt engineered from brushed cotton fleece with bold Black Arena front artwork.",
    category: "hoodies",
    basePricePesewas: 30000, // GH₵300
    isFeatured: true,
    isNewArrival: false,
    images: [
      {
        url: "/products/sweatshirt/black-front.jpg",
        publicId: "products/sweatshirt/black-front",
        alt: "Sweatshirt (long sleeve), black, front",
        design: "Black",
        view: "front",
      },
      {
        url: "/products/sweatshirt/white-front.jpg",
        publicId: "products/sweatshirt/white-front",
        alt: "Sweatshirt (long sleeve), white, front",
        design: "White",
        view: "front",
      },
    ],
    variants: buildVariants(
      "SW",
      [
        { code: "BLK", design: "Black", colorHex: "#0A0A0A" },
        { code: "WHT", design: "White", colorHex: "#F0F9FF" },
      ],
      30000
    ),
  },
  {
    name: "Normal Tee – Astronaut",
    slug: "normal-tee-astronaut",
    description:
      "Astronaut edition Black Arena graphic tee in deep black with crisp front print.",
    category: "tees",
    basePricePesewas: 25000, // GH₵250
    isFeatured: false,
    isNewArrival: false,
    images: [
      {
        url: "/products/normal-tee-astronaut/black-front.jpg",
        publicId: "products/normal-tee-astronaut/black-front",
        alt: "Normal Tee – Astronaut, black, front",
        design: "Black",
        view: "front",
      },
    ],
    variants: buildVariants(
      "ASTRO",
      [{ code: "BLK", design: "Black", colorHex: "#0A0A0A" }],
      25000
    ),
  },
  {
    name: "Ringer Tee",
    slug: "ringer-tee",
    description:
      "Contrast collar and sleeve-trim ringer tee with bold Black Arena street graphic.",
    category: "tees",
    basePricePesewas: 25000, // GH₵250
    isFeatured: true,
    isNewArrival: false,
    images: [
      {
        url: "/products/ringer-tee/black-red-front.jpg",
        publicId: "products/ringer-tee/black-red-front",
        alt: "Ringer Tee, black / red trim, front",
        design: "Black / Red trim",
        view: "front",
      },
    ],
    variants: buildVariants(
      "RING",
      [{ code: "BLKRED", design: "Black / Red trim", colorHex: "#DC2626" }],
      25000
    ),
  },
  {
    name: "Normal Tee – Angel",
    slug: "normal-tee-angel",
    description:
      "Angel edition Black Arena tee in heavyweight combed cotton.",
    category: "tees",
    basePricePesewas: 25000, // GH₵250
    isFeatured: false,
    isNewArrival: false,
    images: [
      {
        url: "/products/normal-tee-angel/black-front.jpg",
        publicId: "products/normal-tee-angel/black-front",
        alt: "Normal Tee – Angel, black, front",
        design: "Black",
        view: "front",
      },
      {
        url: "/products/normal-tee-angel/white-front.jpg",
        publicId: "products/normal-tee-angel/white-front",
        alt: "Normal Tee – Angel, white, front",
        design: "White",
        view: "front",
      },
    ],
    variants: buildVariants(
      "ANGEL",
      [
        { code: "BLK", design: "Black", colorHex: "#0A0A0A" },
        { code: "WHT", design: "White", colorHex: "#F0F9FF" },
      ],
      25000
    ),
  },
  {
    name: "Acidic Wash Tee",
    slug: "acidic-wash-tee",
    description:
      "Vintage acidic-washed black tee finished with a minimalist Black Arena chest crest.",
    category: "tees",
    basePricePesewas: 25000, // GH₵250
    isFeatured: true,
    isNewArrival: false,
    images: [
      {
        url: "/products/acidic-wash-tee/black-front.jpg",
        publicId: "products/acidic-wash-tee/black-front",
        alt: "Acidic Wash Tee, black (washed look), front",
        design: "Black (washed look)",
        view: "front",
      },
    ],
    variants: buildVariants(
      "ACID",
      [{ code: "BLK", design: "Black (washed look)", colorHex: "#1F2937" }],
      25000
    ),
  },
  {
    name: "Tracksuit",
    slug: "tracksuit",
    description:
      "Black tracksuit set (hooded jacket and wide-leg pants) with olive floral panels, white piping, 99 print and the Black Arena logo.",
    category: "hoodies",
    basePricePesewas: 50000, // GH₵500
    isFeatured: true,
    isNewArrival: false,
    images: [
      {
        url: "/products/tracksuit/black-front.jpg",
        publicId: "products/tracksuit/black-front",
        alt: "Black Arena Tracksuit set, front and back views of black hooded jacket and wide-leg pants with olive floral panels and white piping",
        design: "Black / Olive Floral",
        view: "front",
      },
    ],
    variants: buildVariants(
      "TRK",
      [{ code: "BLK", design: "Black / Olive Floral", colorHex: "#0A0A0A" }],
      50000
    ),
  },
  {
    name: "Normal Cap",
    slug: "normal-cap-cream-green",
    description:
      "Cream snapback with green flat brim and black embroidered BLACK ARENA lettering with yellow outline.",
    category: "caps",
    basePricePesewas: 15000, // GH₵150
    isFeatured: true,
    isNewArrival: false,
    images: [
      {
        url: "/products/normal-cap-cream-green/front.jpg",
        publicId: "products/normal-cap-cream-green/front",
        alt: "Black Arena Normal Cap in cream crown with green flat brim and black embroidered lettering",
        design: "Cream/Green",
        view: "front",
      },
    ],
    variants: [
      {
        sku: "BA-CAP-CRGR-OS",
        size: "ONE_SIZE",
        design: "Cream/Green",
        colorHex: "#F5F2EB",
        pricePesewas: 15000,
        stock: null,
      },
    ],
  },
  {
    name: "Normal Cap",
    slug: "normal-cap-green-yellow",
    description:
      "Dark green snapback with yellow flat brim and yellow embroidered BLACK ARENA lettering.",
    category: "caps",
    basePricePesewas: 15000, // GH₵150
    isFeatured: true,
    isNewArrival: false,
    images: [
      {
        url: "/products/normal-cap-green-yellow/front.jpg",
        publicId: "products/normal-cap-green-yellow/front",
        alt: "Black Arena Normal Cap in dark green crown with yellow flat brim and yellow embroidered lettering",
        design: "Green/Yellow",
        view: "front",
      },
    ],
    variants: [
      {
        sku: "BA-CAP-GRYL-OS",
        size: "ONE_SIZE",
        design: "Green/Yellow",
        colorHex: "#1B4332",
        pricePesewas: 15000,
        stock: null,
      },
    ],
  },
  {
    name: "Battle Angel",
    slug: "battle-angel",
    description:
      "Heavyweight black graphic tee featuring the Battle Angel winged skull artwork and Black Arena chest typography.",
    category: "tees",
    basePricePesewas: 25000, // GH₵250
    isFeatured: true,
    isNewArrival: false,
    images: [
      {
        url: "/products/battle-angel/black-front.jpg",
        publicId: "products/battle-angel/black-front",
        alt: "Battle Angel, black graphic tee, front",
        design: "Black",
        view: "front",
      },
    ],
    variants: buildVariants(
      "BANG",
      [{ code: "BLK", design: "Black", colorHex: "#0A0A0A" }],
      25000
    ),
  },
  {
    name: "Ringer Tee (White / Green)",
    slug: "ringer-tee-white-green",
    description:
      "Contrast forest-green collar and sleeve-trim white ringer tee with bold Black Arena street graphic.",
    category: "tees",
    basePricePesewas: 25000, // GH₵250
    isFeatured: true,
    isNewArrival: false,
    images: [
      {
        url: "/products/ringer-tee/white-green-front.jpg",
        publicId: "products/ringer-tee/white-green-front",
        alt: "Ringer Tee, white / green trim, front",
        design: "White / Green trim",
        view: "front",
      },
    ],
    variants: buildVariants(
      "RINGWG",
      [{ code: "WGR", design: "White / Green trim", colorHex: "#10B981" }],
      25000
    ),
  },
];

async function main() {
  console.log("Seeding Black Arena catalog (11 products) + store settings...");

  // Default configurable store settings
  const defaultSettings: Record<string, string> = {
    delivery_fee_pesewas: "0",
    brand_whatsapp: process.env.NEXT_PUBLIC_BRAND_WHATSAPP || "233203147215",
    brand_instagram:
      process.env.NEXT_PUBLIC_BRAND_INSTAGRAM ||
      "https://www.instagram.com/blackarena0?cnvx=MTM0c202MDBsejdiag%3D%3D&utm_source=qr",
  };

  for (const [key, value] of Object.entries(defaultSettings)) {
    await prisma.storeSetting.upsert({
      where: { key },
      update: {},
      create: { key, value },
    });
  }

  // Remove any legacy/demo products not in the 7-product catalog (archive if referenced by existing orders)
  const activeSlugs = SEED_PRODUCTS.map((p) => p.slug);
  const extraProducts = await prisma.product.findMany({
    where: { slug: { notIn: activeSlugs } },
    select: { id: true, _count: { select: { orderItems: true } } },
  });
  const deletableIds = extraProducts
    .filter((p) => p._count.orderItems === 0)
    .map((p) => p.id);
  const archivableIds = extraProducts
    .filter((p) => p._count.orderItems > 0)
    .map((p) => p.id);

  if (deletableIds.length > 0) {
    await prisma.product.deleteMany({
      where: { id: { in: deletableIds } },
    });
  }
  if (archivableIds.length > 0) {
    await prisma.product.updateMany({
      where: { id: { in: archivableIds } },
      data: { isArchived: true, isFeatured: false, isNewArrival: false },
    });
  }

  for (const item of SEED_PRODUCTS) {
    const upserted = await prisma.product.upsert({
      where: { slug: item.slug },
      update: {
        name: item.name,
        description: item.description,
        category: item.category,
        basePricePesewas: item.basePricePesewas,
        isFeatured: item.isFeatured,
        isNewArrival: item.isNewArrival,
        isArchived: false,
        images: item.images,
      },
      create: {
        name: item.name,
        slug: item.slug,
        description: item.description,
        category: item.category,
        basePricePesewas: item.basePricePesewas,
        isFeatured: item.isFeatured,
        isNewArrival: item.isNewArrival,
        isArchived: false,
        images: item.images,
      },
    });

    for (const v of item.variants) {
      await prisma.productVariant.upsert({
        where: { sku: v.sku },
        update: {
          productId: upserted.id,
          size: v.size,
          design: v.design,
          colorHex: v.colorHex,
          pricePesewas: v.pricePesewas,
          isActive: true,
        },
        create: {
          productId: upserted.id,
          sku: v.sku,
          size: v.size,
          design: v.design,
          colorHex: v.colorHex,
          pricePesewas: v.pricePesewas,
          stock: v.stock,
          isActive: true,
        },
      });
    }
  }

  console.log("Seed complete: 11 Black Arena products & store settings ready.");
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
