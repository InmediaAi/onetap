import type { Metadata } from "next";
import Header from "@/components/Header";
import CatalogClient from "@/components/CatalogClient";
import SiteFooter from "@/components/SiteFooter";
import CuratorHeroReel from "@/components/CuratorHeroReel";
import { queryProducts } from "@/lib/data/productQuery";
import { getFacetRows } from "@/lib/data/facetSource";
import { computeFacets, parseFilters, EMPTY_FILTERS } from "@/lib/data/facets";
import { getTryonShowcase } from "@/lib/data/tryonShowcase";

const PAGE_SIZE = 20;
const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

// Filtered views (?brands=…, ?occasions=…) all canonicalize to the clean
// /curator URL so query-string variants consolidate instead of competing.
export const metadata: Metadata = {
  alternates: { canonical: `${SITE_URL}/curator` },
};

export default async function CuratorPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  // Honor a URL brand pre-select (e.g. a /brands landing CTA → ?brands=Ganni):
  // query the FILTERED first page server-side so the deep-link lands correct with
  // no unfiltered flash. Facets stay computed over the full catalog (EMPTY_FILTERS)
  // so the quick-brand row is the complete, stable set.
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(await searchParams)) {
    if (Array.isArray(v)) v.forEach((x) => sp.append(k, x));
    else if (v != null) sp.set(k, v);
  }
  const filters = parseFilters(sp);
  const initialBrand = filters.brands[0] ?? null;
  const initialOccasions = filters.occasions;

  const [{ products, total }, facetRows, heroClips] = await Promise.all([
    queryProducts(filters, 1, PAGE_SIZE),
    getFacetRows(),
    getTryonShowcase().catch(() => []),
  ]);
  const facets = computeFacets(facetRows, EMPTY_FILTERS);

  return (
    <main>
      <Header />

      {heroClips.length > 0 ? (
        // Admin-managed try-on clips auto-scroll behind the heading (set in
        // /admin → Home → "Curator hero clips"). Falls back to plain text below.
        <section className="sec-hero curator-hero curator-showcase">
          <CuratorHeroReel clips={heroClips.slice(0, 10)} />
          <span className="curator-showcase-scrim" aria-hidden="true" />
          <div className="curator-showcase-body">
            <h1>
              Tap Any Piece · See It On You
              <br />
              limited free edition
            </h1>
            <p className="sec-sub">Curated edits from 100+ luxury houses.</p>
          </div>
        </section>
      ) : (
        <section className="sec-hero curator-hero">
          <h1>
            Tap Any Piece · See It On You
            <br />
            limited free edition
          </h1>
          <p className="sec-sub">Curated edits from 100+ luxury houses.</p>
        </section>
      )}

      <CatalogClient
        initialProducts={products}
        initialTotal={total}
        initialFacets={facets}
        initialBrand={initialBrand}
        initialOccasions={initialOccasions}
      />

      <SiteFooter />
    </main>
  );
}
