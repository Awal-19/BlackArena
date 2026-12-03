export type CategoryKey = "tees" | "hoodies" | "sets" | "accessories";

export interface CategoryInfo {
  slug: CategoryKey;
  name: string;
  shortName: string;
  description: string;
  heroImage: string;
}

export const CATEGORIES: CategoryInfo[] = [
  {
    slug: "tees",
    name: "T-Shirts & Graphic Tees",
    shortName: "Tees",
    description: "300 GSM heavyweight boxy tees engineered for Accra heat and sharp structure.",
    heroImage: "/images/look-6.jpg",
  },
  {
    slug: "hoodies",
    name: "Hoodies & Sweatshirts",
    shortName: "Hoodies",
    description: "450 GSM French terry silhouettes finished with metallic gold embroidery.",
    heroImage: "/images/look-3.jpg",
  },
  {
    slug: "sets",
    name: "Two-Piece Sets & Tracksuits",
    shortName: "Two-Piece Sets",
    description: "Coordinated monotone luxury sets built for effortless day-to-night presence.",
    heroImage: "/images/look-2.jpg",
  },
  {
    slug: "accessories",
    name: "Caps, Totes & Accessories",
    shortName: "Accessories",
    description: "Structured crowns, heavyweight canvas totes, and gold-accented essentials.",
    heroImage: "/images/look-4.jpg",
  },
];

export const PRODUCT_SIZES = [
  "XS",
  "S",
  "M",
  "L",
  "XL",
  "XXL",
  "ONE_SIZE",
] as const;

export type ProductSizeKey = (typeof PRODUCT_SIZES)[number];

export const GHANA_REGIONS = [
  { code: "GREATER_ACCRA", label: "Greater Accra", deliveryFeePesewas: 0 },
  { code: "ASHANTI", label: "Ashanti", deliveryFeePesewas: 0 },
  { code: "WESTERN", label: "Western", deliveryFeePesewas: 0 },
  { code: "CENTRAL", label: "Central", deliveryFeePesewas: 0 },
  { code: "EASTERN", label: "Eastern", deliveryFeePesewas: 0 },
  { code: "VOLTA", label: "Volta", deliveryFeePesewas: 0 },
  { code: "NORTHERN", label: "Northern", deliveryFeePesewas: 0 },
  { code: "BONO", label: "Bono", deliveryFeePesewas: 0 },
  { code: "BONO_EAST", label: "Bono East", deliveryFeePesewas: 0 },
  { code: "AHAFO", label: "Ahafo", deliveryFeePesewas: 0 },
  { code: "SAVANNAH", label: "Savannah", deliveryFeePesewas: 0 },
  { code: "NORTH_EAST", label: "North East", deliveryFeePesewas: 0 },
  { code: "UPPER_EAST", label: "Upper East", deliveryFeePesewas: 0 },
  { code: "UPPER_WEST", label: "Upper West", deliveryFeePesewas: 0 },
  { code: "OTI", label: "Oti", deliveryFeePesewas: 0 },
  { code: "WESTERN_NORTH", label: "Western North", deliveryFeePesewas: 0 },
] as const;

export type GhanaRegionKey = (typeof GHANA_REGIONS)[number]["code"];

export const MOMO_NETWORKS = [
  {
    code: "MTN",
    label: "MTN MoMo",
    paystackProvider: "mtn",
    badgeColor: "#FFCC00",
    ussdHint: "Approve prompt on your phone or dial *170# -> My Wallet -> My Approvals.",
  },
  {
    code: "TELECEL",
    label: "Telecel Cash",
    paystackProvider: "vod",
    badgeColor: "#E60000",
    ussdHint: "Approve the Telecel Cash prompt on your handset using your PIN.",
  },
  {
    code: "AT",
    label: "AT Money",
    paystackProvider: "tgo",
    badgeColor: "#0066CC",
    ussdHint: "Approve the AT Money prompt on your handset or dial *110#.",
  },
] as const;

export type MomoNetworkKey = (typeof MOMO_NETWORKS)[number]["code"];

export const MAX_QTY_PER_ITEM = 10;
export const GREATER_ACCRA_DELIVERY_PESEWAS = 0;
export const REGIONAL_DELIVERY_PESEWAS = 0;

