import type { Metadata, Viewport } from "next";
import Image from "next/image";
import { Inter, Space_Grotesk } from "next/font/google";
import "./globals.css";
import { CartProvider } from "@/context/CartContext";
import { Interactive3DEffects } from "@/components/ui/Interactive3DEffects";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-space-grotesk",
  weight: ["500", "600", "700"],
  display: "swap",
});

const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: {
    default: "BLACKARENA — Minimalist Luxury Streetwear | Accra, Ghana",
    template: "%s | BLACKARENA",
  },
  description:
    "Contemporary Ghanaian luxury streetwear engineered in Accra. Shop heavyweight tees, hoodies, tracksuits, and caps. Order directly on WhatsApp.",
  keywords: [
    "BlackArena",
    "Ghana streetwear",
    "Accra clothing brand",
    "luxury streetwear Ghana",
    "sweatshirts Accra",
    "graphic tees Ghana",
  ],
  icons: {
    icon: "/logo.jpg",
    apple: "/logo.jpg",
  },
  openGraph: {
    type: "website",
    locale: "en_GH",
    url: appUrl,
    siteName: "BLACKARENA",
    title: "BLACKARENA — Minimalist Luxury Streetwear | Ghana",
    description:
      "Heavyweight silhouettes in Black, Ice White, and Red. Shop tees, hoodies, tracksuits, and caps — order directly on WhatsApp.",
    images: [
      {
        url: "/images/hero-bg.jpg",
        width: 1200,
        height: 630,
        alt: "BLACKARENA Minimalist Luxury Streetwear Ghana",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "BLACKARENA — Minimalist Luxury Streetwear",
    description:
      "Engineered in Accra. Shop tees, hoodies, tracksuits, and caps in GH₵.",
    images: ["/images/hero-bg.jpg"],
  },
};

export const viewport: Viewport = {
  themeColor: "#0A0A0A",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${spaceGrotesk.variable}`}>
      <body className="font-sans antialiased bg-transparent text-alabaster selection:bg-gold selection:text-alabaster relative">
        {/* Global Logo Backdrop */}
        <div
          aria-hidden="true"
          className="fixed inset-0 z-0 pointer-events-none overflow-hidden bg-obsidian"
        >
          <Image
            src="/images/hero-bg.jpg"
            alt=""
            fill
            priority
            className="object-cover object-[center_20%] opacity-55 select-none"
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                "radial-gradient(circle at center, rgba(220,38,38,0.18) 0%, rgba(5,7,10,0.14) 60%, rgba(5,7,10,0.48) 100%)",
            }}
          />
        </div>
        <div className="relative z-10">
          <CartProvider>
            <Interactive3DEffects />
            {children}
          </CartProvider>
        </div>
      </body>
    </html>
  );
}

