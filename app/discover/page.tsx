import type { Metadata } from "next";
import { Suspense } from "react";
import Header from "@/components/Header";
import SiteFooter from "@/components/SiteFooter";
import DiscoverClient from "@/components/DiscoverClient";
import { discoverProducts } from "@/lib/data/discover";

export const revalidate = 3600; // ISR — refresh the trending seed hourly.

export const metadata: Metadata = {
  title: "Discover — search luxury pieces for any occasion | OneTap Atelier",
  description:
    "Type any occasion, piece, or vibe and instantly see curated luxury pieces — then try them on yourself in one tap.",
};

export default async function DiscoverPage() {
  // Seed with trending pieces so the grid is never empty before the first search.
  const { products } = await discoverProducts("", 24);
  return (
    <main>
      <Header />
      <Suspense fallback={null}>
        <DiscoverClient initialProducts={products} />
      </Suspense>
      <SiteFooter />
    </main>
  );
}
