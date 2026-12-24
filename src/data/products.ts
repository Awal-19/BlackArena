import type { CategoryKey, ProductSizeKey } from "@/lib/constants";
import type { ProductCardData } from "@/components/product/ProductCard";

export interface StaticProductImage {
  url: string;
  publicId: string;
  alt: string;
  design: string;
  view: "front" | "back" | "detail";
}

export interface StaticProductVariant {
  id: string;
  sku: string;
  size: ProductSizeKey;
  design: string;
  colorHex: string | null;
  pricePesewas: number;
  stock: number | null;
  imageUrl: string | null;
}

export interface StaticProduct {
  id: string;
  name: string;
  slug: string;
  description: string;
  category: CategoryKey;
  basePricePesewas: number;
  isFeatured: boolean;
  isNewArrival: boolean;
  images: StaticProductImage[];
  variants: StaticProductVariant[];
}

const DEFAULT_SIZES: ProductSizeKey[] = ["S", "M", "L", "XL"];

function buildVariants(
  productId: string,
  prefix: string,
  colours: Array<{ code: string; design: string; colorHex: string }>,
  pricePesewas: number
): StaticProductVariant[] {
  const list: StaticProductVariant[] = [];
  for (const c of colours) {
    for (const size of DEFAULT_SIZES) {
      const sku = `BA-${prefix}-${c.code}-${size}`;
      list.push({
        id: `${productId}-${sku.toLowerCase()}`,
        sku,
        size,
        design: c.design,
        colorHex: c.colorHex,
        pricePesewas,
        stock: null,
        imageUrl: null,
      });
    }
  }
  return list;
}

export const PRODUCTS: StaticProduct[] = [
  {
    id: "prod-normal-tee",
    name: "Normal Tee",
    slug: "normal-tee",
    description:
      "Signature Black Arena heavyweight tee with front and back graphic detailing. Cut in a structured boxy fit for everyday wear.",
    category: "tees",
    basePricePesewas: 25000,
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
      "prod-normal-tee",
      "NTEE",
      [
        { code: "BLK", design: "Black", colorHex: "#0A0A0A" },
        { code: "WHT", design: "White", colorHex: "#F0F9FF" },
      ],
      25000
    ),
  },
  {
    id: "prod-sweatshirt",
    name: "Sweatshirt (long sleeve)",
    slug: "sweatshirt",
    description:
      "Heavyweight long-sleeve crewneck sweatshirt engineered from brushed cotton fleece with bold Black Arena front artwork.",
    category: "hoodies",
    basePricePesewas: 30000,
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
      "prod-sweatshirt",
      "SW",
      [
        { code: "BLK", design: "Black", colorHex: "#0A0A0A" },
        { code: "WHT", design: "White", colorHex: "#F0F9FF" },
      ],
      30000
    ),
  },
  {
    id: "prod-normal-tee-astronaut",
    name: "Normal Tee – Astronaut",
    slug: "normal-tee-astronaut",
    description:
      "Astronaut edition Black Arena graphic tee in deep black with crisp front print.",
    category: "tees",
    basePricePesewas: 25000,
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
      "prod-normal-tee-astronaut",
      "ASTRO",
      [{ code: "BLK", design: "Black", colorHex: "#0A0A0A" }],
      25000
    ),
  },
  {
    id: "prod-ringer-tee",
    name: "Ringer Tee",
    slug: "ringer-tee",
    description:
      "Contrast collar and sleeve-trim ringer tee with bold Black Arena street graphic.",
    category: "tees",
    basePricePesewas: 25000,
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
      "prod-ringer-tee",
      "RING",
      [{ code: "BRD", design: "Black / Red trim", colorHex: "#DC2626" }],
      25000
    ),
  },
  {
    id: "prod-normal-tee-angel",
    name: "Normal Tee – Angel",
    slug: "normal-tee-angel",
    description:
      "Angel edition Black Arena tee in heavyweight combed cotton.",
    category: "tees",
    basePricePesewas: 25000,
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
      "prod-normal-tee-angel",
      "ANGEL",
      [
        { code: "BLK", design: "Black", colorHex: "#0A0A0A" },
        { code: "WHT", design: "White", colorHex: "#F0F9FF" },
      ],
      25000
    ),
  },
  {
    id: "prod-acidic-wash-tee",
    name: "Acidic Wash Tee",
    slug: "acidic-wash-tee",
    description:
      "Vintage acidic-washed black tee finished with a minimalist Black Arena chest crest.",
    category: "tees",
    basePricePesewas: 25000,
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
      "prod-acidic-wash-tee",
      "ACID",
      [{ code: "BLK", design: "Black (washed look)", colorHex: "#1F2937" }],
      25000
    ),
  },
  {
    id: "prod-tracksuit",
    name: "Tracksuit",
    slug: "tracksuit",
    description:
      "Black tracksuit set (hooded jacket and wide-leg pants) with olive floral panels, white piping, 99 print and the Black Arena logo.",
    category: "hoodies",
    basePricePesewas: 50000,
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
      "prod-tracksuit",
      "TRK",
      [{ code: "BLK", design: "Black / Olive Floral", colorHex: "#0A0A0A" }],
      50000
    ),
  },
  {
    id: "prod-normal-cap-cream-green",
    name: "Normal Cap",
    slug: "normal-cap-cream-green",
    description:
      "Cream snapback with green flat brim and black embroidered BLACK ARENA lettering with yellow outline.",
    category: "caps",
    basePricePesewas: 15000,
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
        id: "prod-normal-cap-cream-green-ba-cap-crgr-os",
        sku: "BA-CAP-CRGR-OS",
        size: "ONE_SIZE",
        design: "Cream/Green",
        colorHex: "#F5F2EB",
        pricePesewas: 15000,
        stock: null,
        imageUrl: null,
      },
    ],
  },
  {
    id: "prod-normal-cap-green-yellow",
    name: "Normal Cap",
    slug: "normal-cap-green-yellow",
    description:
      "Dark green snapback with yellow flat brim and yellow embroidered BLACK ARENA lettering.",
    category: "caps",
    basePricePesewas: 15000,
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
        id: "prod-normal-cap-green-yellow-ba-cap-gryl-os",
        sku: "BA-CAP-GRYL-OS",
        size: "ONE_SIZE",
        design: "Green/Yellow",
        colorHex: "#1B4332",
        pricePesewas: 15000,
        stock: null,
        imageUrl: null,
      },
    ],
  },
  {
    id: "prod-battle-angel",
    name: "Battle Angel",
    slug: "battle-angel",
    description:
      "Heavyweight black graphic tee featuring the Battle Angel winged skull artwork and Black Arena chest typography.",
    category: "tees",
    basePricePesewas: 25000,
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
      "prod-battle-angel",
      "BANG",
      [{ code: "BLK", design: "Black", colorHex: "#0A0A0A" }],
      25000
    ),
  },
  {
    id: "prod-ringer-tee-white-green",
    name: "Ringer Tee (White / Green)",
    slug: "ringer-tee-white-green",
    description:
      "Contrast forest-green collar and sleeve-trim white ringer tee with bold Black Arena street graphic.",
    category: "tees",
    basePricePesewas: 25000,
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
      "prod-ringer-tee-white-green",
      "RINGWG",
      [{ code: "WGR", design: "White / Green trim", colorHex: "#10B981" }],
      25000
    ),
  },
];

export function toProductCardData(p: StaticProduct): ProductCardData {
  const hasUnlimited = p.variants.some((v) => v.stock === null);
  const totalStock = hasUnlimited
    ? null
    : p.variants.reduce((acc, v) => acc + (v.stock ?? 0), 0);
  const designMap = new Map<string, string | null>();
  for (const v of p.variants) {
    if (!designMap.has(v.design)) {
      designMap.set(v.design, v.colorHex);
    }
  }
  return {
    id: p.id,
    name: p.name,
    slug: p.slug,
    category: p.category,
    basePricePesewas: p.basePricePesewas,
    isNewArrival: p.isNewArrival,
    images: p.images,
    totalStock,
    availableDesigns: Array.from(designMap.entries()).map(
      ([design, colorHex]) => ({ design, colorHex })
    ),
  };
}

export function getFeaturedProducts(limit = 4): ProductCardData[] {
  return PRODUCTS.filter((p) => p.isFeatured).slice(0, limit).map(toProductCardData);
}

export function getNewArrivals(limit = 8): ProductCardData[] {
  const marked = PRODUCTS.filter((p) => p.isNewArrival);
  const source = marked.length > 0 ? marked : PRODUCTS;
  return source.slice(0, limit).map(toProductCardData);
}

export function getProductBySlug(slug: string): StaticProduct | undefined {
  return PRODUCTS.find((p) => p.slug === slug);
}

export function filterProducts(opts: {
  q?: string;
  category?: string;
  minPriceGhs?: number;
  maxPriceGhs?: number;
  newArrivals?: boolean;
  sort?: string;
}): ProductCardData[] {
  const q = opts.q?.trim().toLowerCase() ?? "";
  const category = opts.category?.trim().toLowerCase() ?? "";
  const minPesewas =
    opts.minPriceGhs && Number.isFinite(opts.minPriceGhs) && opts.minPriceGhs > 0
      ? Math.round(opts.minPriceGhs * 100)
      : null;
  const maxPesewas =
    opts.maxPriceGhs && Number.isFinite(opts.maxPriceGhs) && opts.maxPriceGhs > 0
      ? Math.round(opts.maxPriceGhs * 100)
      : null;

  let list = PRODUCTS.filter((p) => {
    if (category && p.category.toLowerCase() !== category) return false;
    if (opts.newArrivals && !p.isNewArrival) return false;
    if (minPesewas !== null && p.basePricePesewas < minPesewas) return false;
    if (maxPesewas !== null && p.basePricePesewas > maxPesewas) return false;
    if (q) {
      const hay = `${p.name} ${p.description} ${p.category}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  if (opts.sort === "price_asc") {
    list = [...list].sort((a, b) => a.basePricePesewas - b.basePricePesewas);
  } else if (opts.sort === "price_desc") {
    list = [...list].sort((a, b) => b.basePricePesewas - a.basePricePesewas);
  }

  return list.map(toProductCardData);
}
