"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Search } from "lucide-react";
import ProductCard from "@/components/ProductCard";
import { useStartTryOn } from "@/lib/billing/useStartTryOn";
import { type Product } from "@/lib/data/products";

/** Tappable prompts — seeded from occasions + categories to encourage typing. */
const CHIPS = [
  "Wedding Guest",
  "Date Night",
  "Cocktail",
  "Vacation",
  "Work",
  "Dresses",
  "Blazers",
  "Denim",
  "Black Tie",
];

const PLACEHOLDERS = [
  "wedding guest dress",
  "date night",
  "black blazer",
  "something for a gala",
  "vacation linen",
  "office tailoring",
];

export default function DiscoverClient({ initialProducts }: { initialProducts: Product[] }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const startTryOn = useStartTryOn();

  const initialQ = searchParams.get("q") ?? "";
  const [query, setQuery] = useState(initialQ);
  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [fellBack, setFellBack] = useState(!initialQ);
  const [loading, setLoading] = useState(false);
  const [phIdx, setPhIdx] = useState(0);
  // The query the current `products` correspond to (for the results heading).
  const [resultQ, setResultQ] = useState(initialQ);

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const reqIdRef = useRef(0);

  // Cycle the placeholder hint (only while the box is empty).
  useEffect(() => {
    if (query) return;
    const t = setInterval(() => setPhIdx((i) => (i + 1) % PLACEHOLDERS.length), 2600);
    return () => clearInterval(t);
  }, [query]);

  const runSearch = useCallback(
    async (q: string) => {
      const rid = ++reqIdRef.current;
      setLoading(true);
      try {
        const res = await fetch(`/api/discover?q=${encodeURIComponent(q)}`, { cache: "no-store" });
        const data = await res.json();
        if (rid !== reqIdRef.current) return; // a newer search superseded this one
        setProducts(data.products ?? []);
        setFellBack(Boolean(data.fellBack));
        setResultQ(q);
      } catch {
        /* keep the last results — never blank */
      } finally {
        if (rid === reqIdRef.current) setLoading(false);
      }
    },
    [],
  );

  // If we deep-linked with ?q=, run it once on mount (initialProducts is trending).
  const didInit = useRef(false);
  useEffect(() => {
    if (didInit.current) return;
    didInit.current = true;
    if (initialQ) void runSearch(initialQ);
  }, [initialQ, runSearch]);

  function onChange(value: string) {
    setQuery(value);
    // reflect in the URL (shareable, shallow — no scroll)
    const sp = new URLSearchParams(Array.from(searchParams.entries()));
    if (value.trim()) sp.set("q", value.trim());
    else sp.delete("q");
    router.replace(`/discover${sp.toString() ? `?${sp}` : ""}`, { scroll: false });

    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => void runSearch(value.trim()), 250);
  }

  function pickChip(term: string) {
    onChange(term);
  }

  const headingLabel = !resultQ.trim() || fellBack
    ? "Curated for you"
    : `Results for “${resultQ.trim()}”`;

  return (
    <div className="discover">
      <section className="dsc-hero">
        <div className="lp-wrap">
          <p className="eyebrow">Search the atelier</p>
          <h1 className="dsc-title">What are you <em>dressing for?</em></h1>

          <div className="dsc-search">
            <Search size={18} strokeWidth={1.6} className="dsc-search-ic" />
            <input
              type="text"
              value={query}
              autoFocus
              onChange={(e) => onChange(e.target.value)}
              placeholder={`Try “${PLACEHOLDERS[phIdx]}”`}
              aria-label="Search pieces, occasions, categories"
            />
            {query && (
              <button className="dsc-clear" onClick={() => onChange("")} aria-label="Clear search">
                ×
              </button>
            )}
          </div>

          <div className="dsc-chips">
            {CHIPS.map((c) => (
              <button
                key={c}
                type="button"
                className={"dsc-chip" + (resultQ.trim().toLowerCase() === c.toLowerCase() ? " on" : "")}
                onClick={() => pickChip(c)}
              >
                {c}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="dsc-results lp-wrap">
        <div className="dsc-results-head">
          <h2>{headingLabel}</h2>
          <span className="dsc-count">{products.length} {products.length === 1 ? "piece" : "pieces"}</span>
        </div>

        {products.length === 0 ? (
          <p className="dsc-empty">Loading the edit…</p>
        ) : (
          <div className={"grid-list" + (loading ? " is-loading" : "")}>
            {products.map((p, i) => (
              <ProductCard key={p.id} product={p} index={i} onTry={startTryOn} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
